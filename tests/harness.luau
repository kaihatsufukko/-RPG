--!nocheck
-- Roblox の外（Lune）でゲームのコードを動かすための、かんたんな代用環境。
-- ビルドした place ファイルを読み込み、足りない機能（イベント、通信、保存など）を代用品で埋める。
-- プロパティ名や Enum の間違いは Lune が本物の定義と照らしてエラーにしてくれる。
-- 物理や描画は再現しない。Lune にもともとあるプロパティ（Position など）は差し替えられない。

local fs = require("@lune/fs")
local luau = require("@lune/luau")
local roblox = require("@lune/roblox")

local Instance = roblox.Instance

local Harness = {}

-- 今テスト中の世界。代用メソッドはここを見る。
local current = nil

local function deepCopy(value)
	if type(value) ~= "table" then
		return value
	end
	local copy = {}
	for k, v in value do
		copy[k] = deepCopy(v)
	end
	return copy
end

---------------------------------------------------------------------
-- 代用メソッド・プロパティの登録（プロセス全体で1回だけ）
---------------------------------------------------------------------

local function signalOf(instance, name)
	return current.signal(instance, name)
end

local function defineSignal(className, name)
	roblox.implementProperty(className, name, function(self)
		return signalOf(self, name)
	end)
end

local installed = false
local function install()
	if installed then
		return
	end
	installed = true

	roblox.implementMethod("Instance", "WaitForChild", function(self, name)
		return self:FindFirstChild(name)
	end)
	defineSignal("Instance", "DescendantAdded")
	defineSignal("Instance", "Destroying")

	roblox.implementMethod("DataModel", "BindToClose", function(_, callback)
		table.insert(current.closeCallbacks, callback)
	end)

	-- Players
	defineSignal("Players", "PlayerAdded")
	defineSignal("Players", "PlayerRemoving")
	roblox.implementMethod("Players", "GetPlayers", function(self)
		local players = {}
		for _, child in self:GetChildren() do
			if child:IsA("Player") then
				table.insert(players, child)
			end
		end
		return players
	end)

	-- Player
	defineSignal("Player", "CharacterAdded")
	defineSignal("Player", "CharacterRemoving")
	roblox.implementMethod("Player", "Kick", function(self, message)
		current.kicked[self] = message or ""
	end)

	-- 通信。本物と同じく、表は複製して渡す。
	defineSignal("RemoteEvent", "OnServerEvent")
	defineSignal("RemoteEvent", "OnClientEvent")
	roblox.implementMethod("RemoteEvent", "FireClient", function(self, player, ...)
		if player == current.localPlayer then
			signalOf(self, "OnClientEvent"):Fire(table.unpack(deepCopy({ ... })))
		end
	end)
	roblox.implementMethod("RemoteEvent", "FireServer", function(self, ...)
		signalOf(self, "OnServerEvent"):Fire(current.localPlayer, table.unpack(deepCopy({ ... })))
	end)
	roblox.implementProperty("RemoteFunction", "OnServerInvoke", function(self)
		return current.invokeHandlers[self]
	end, function(self, value)
		current.invokeHandlers[self] = value
	end)
	roblox.implementMethod("RemoteFunction", "InvokeServer", function(self, ...)
		local handler = current.invokeHandlers[self]
		assert(handler, "OnServerInvoke is not set")
		return deepCopy(handler(current.localPlayer, table.unpack(deepCopy({ ... }))))
	end)

	-- 各サービス
	defineSignal("ProximityPromptService", "PromptTriggered")
	defineSignal("GuiButton", "Activated")

	roblox.implementMethod("CollectionService", "GetTagged", function(_, tag)
		local tagged = {}
		for _, descendant in current.game:GetDescendants() do
			if descendant:HasTag(tag) then
				table.insert(tagged, descendant)
			end
		end
		return tagged
	end)
	roblox.implementMethod("CollectionService", "GetInstanceAddedSignal", function(_, tag)
		return current.tagSignal(tag)
	end)

	roblox.implementMethod("DataStoreService", "GetDataStore", function()
		if current.options.dataStoreUnavailable then
			error("You must publish this place to the web to access DataStore.")
		end
		return current.store
	end)
	roblox.implementMethod("RunService", "IsStudio", function()
		return current.options.isStudio == true
	end)
	roblox.implementMethod("TweenService", "Create", function(_, instance, _, properties)
		return {
			Play = function()
				for key, value in properties do
					instance[key] = value
				end
			end,
		}
	end)

	-- 物理まわり（位置だけ追う）
	roblox.implementMethod("BasePart", "SetNetworkOwner", function(self, player)
		current.networkOwners[self] = player
	end)
	roblox.implementMethod("Model", "PivotTo", function(self, cframe)
		local primary = self.PrimaryPart
		if primary then
			primary.CFrame = cframe
		end
	end)
	roblox.implementMethod("Model", "ScaleTo", function(self, scale)
		current.scales[self] = scale
	end)
end

---------------------------------------------------------------------
-- 世界を1つ作る
---------------------------------------------------------------------

export type Options = {
	isStudio: boolean?,
	dataStoreUnavailable: boolean?,
	failGet: boolean?,
	storeData: { [string]: any }?,
}

function Harness.new(placePath: string, options: Options?)
	install()

	local world = {}
	world.options = options or {}
	world.game = roblox.deserializePlace(fs.readFile(placePath))
	world.now = 0
	world.errors = {}
	world.warnings = {}
	world.closeCallbacks = {}
	world.characters = {}
	world.kicked = {}
	world.invokeHandlers = {}
	world.networkOwners = {}
	world.scales = {}
	world.localPlayer = nil

	-- 時間を自由に進められるスケジューラ -------------------------------
	local queue = {}
	local sequence = 0

	local function resume(thread, ...)
		local ok, err = coroutine.resume(thread, ...)
		if not ok then
			table.insert(world.errors, debug.traceback(thread, tostring(err)))
		end
	end

	local function schedule(time, thread, args)
		sequence += 1
		table.insert(queue, { time = time, sequence = sequence, thread = thread, args = args })
	end

	local task = {}
	function task.spawn(callback, ...)
		local thread = if type(callback) == "thread" then callback else coroutine.create(callback)
		resume(thread, ...)
		return thread
	end
	function task.defer(callback, ...)
		local thread = coroutine.create(callback)
		schedule(world.now, thread, { ... })
		return thread
	end
	function task.delay(seconds, callback, ...)
		local thread = coroutine.create(callback)
		schedule(world.now + seconds, thread, { ... })
		return thread
	end
	function task.wait(seconds)
		local start = world.now
		schedule(world.now + math.max(seconds or 0, 1 / 60), coroutine.running(), {})
		coroutine.yield()
		return world.now - start
	end
	world.task = task

	local announceTagged

	function world.advance(seconds: number)
		announceTagged()
		local target = world.now + seconds
		while true do
			local bestIndex = nil
			for index, entry in queue do
				if entry.time <= target then
					local best = if bestIndex then queue[bestIndex] else nil
					if not best or entry.time < best.time or (entry.time == best.time and entry.sequence < best.sequence) then
						bestIndex = index
					end
				end
			end
			if not bestIndex then
				break
			end
			local entry = table.remove(queue, bestIndex)
			world.now = math.max(world.now, entry.time)
			resume(entry.thread, table.unpack(entry.args))
			announceTagged()
		end
		world.now = target
	end

	-- イベント -----------------------------------------------------------
	local function newSignal()
		local signal = { handlers = {} }
		function signal:Connect(callback)
			local connection = { Connected = true }
			function connection:Disconnect()
				self.Connected = false
			end
			table.insert(self.handlers, { callback = callback, connection = connection })
			return connection
		end
		function signal:Fire(...)
			for _, handler in table.clone(self.handlers) do
				if handler.connection.Connected then
					task.spawn(handler.callback, ...)
				end
			end
		end
		return signal
	end

	local signals = {}
	function world.signal(instance, name)
		local forInstance = signals[instance]
		if not forInstance then
			forInstance = {}
			signals[instance] = forInstance
		end
		local signal = forInstance[name]
		if not signal then
			signal = newSignal()
			forInstance[name] = signal
		end
		return signal
	end

	local tagSignals = {}
	local tagSeen = {}
	function world.tagSignal(tag)
		local signal = tagSignals[tag]
		if not signal then
			signal = newSignal()
			tagSignals[tag] = signal
			tagSeen[tag] = {}
		end
		return signal
	end

	-- 目印（タグ）の付いたものが新しく現れていたら、待っている側に知らせる
	function announceTagged()
		for tag, signal in tagSignals do
			local seen = tagSeen[tag]
			for _, descendant in world.game:GetDescendants() do
				if not seen[descendant] and descendant:HasTag(tag) then
					seen[descendant] = true
					signal:Fire(descendant)
				end
			end
		end
	end

	-- 保存の代用 ---------------------------------------------------------
	local store = { data = deepCopy(world.options.storeData or {}), getCalls = 0, setCalls = 0 }
	function store:GetAsync(key)
		self.getCalls += 1
		if world.options.failGet then
			error("DataStore request failed")
		end
		return deepCopy(self.data[key])
	end
	function store:SetAsync(key, value)
		self.setCalls += 1
		self.data[key] = deepCopy(value)
	end
	world.store = store

	-- 乱数の代用（毎回同じ並びになる）-----------------------------------
	local seedCounter = 1000
	local Random = {}
	function Random.new(seed)
		seedCounter += 1
		local state = (math.floor(seed or seedCounter) % 2147483646) + 1
		local function nextValue()
			state = (state * 48271) % 2147483647
			return (state - 1) / 2147483646
		end
		local random = {}
		function random:NextNumber(min, max)
			local value = nextValue()
			if min ~= nil then
				return min + (max - min) * value
			end
			return value
		end
		function random:NextInteger(min, max)
			return math.min(max, min + math.floor(nextValue() * (max - min + 1)))
		end
		return random
	end

	-- スクリプトの実行 ---------------------------------------------------
	local moduleCache = {}
	local environmentFor

	local function requireModule(target)
		assert(typeof(target) == "Instance" and target:IsA("ModuleScript"), "require には ModuleScript を渡す")
		local cached = moduleCache[target]
		if cached then
			return cached.value
		end
		local chunk = luau.load(target.Source, { debugName = target:GetFullName(), environment = environmentFor(target) })
		local value = chunk()
		moduleCache[target] = { value = value }
		return value
	end

	function environmentFor(scriptInstance)
		local osCopy = table.clone(os)
		osCopy.clock = function()
			return world.now
		end
		return {
			game = world.game,
			workspace = world.game:GetService("Workspace"),
			script = scriptInstance,
			require = requireModule,
			task = task,
			os = osCopy,
			warn = function(...)
				local parts = {}
				for _, value in { ... } do
					table.insert(parts, tostring(value))
				end
				table.insert(world.warnings, table.concat(parts, " "))
			end,
			Instance = Instance,
			Enum = roblox.Enum,
			Random = Random,
			TweenInfo = { new = function(...)
				return { ... }
			end },
			CFrame = roblox.CFrame,
			Color3 = roblox.Color3,
			ColorSequence = roblox.ColorSequence,
			NumberRange = roblox.NumberRange,
			NumberSequence = roblox.NumberSequence,
			UDim = roblox.UDim,
			UDim2 = roblox.UDim2,
			Vector2 = roblox.Vector2,
			Vector3 = roblox.Vector3,
		}
	end

	-- Script / LocalScript を1つ動かす
	function world.run(scriptInstance)
		local chunk = luau.load(scriptInstance.Source, { debugName = scriptInstance:GetFullName(), environment = environmentFor(scriptInstance) })
		task.spawn(chunk)
	end

	function world.require(moduleScript)
		return requireModule(moduleScript)
	end

	-- プレイヤーの出入り -------------------------------------------------
	function world.addPlayer(userId: number, name: string)
		local players = world.game:GetService("Players")
		local player = Instance.new("Player")
		player.Name = name
		player.UserId = userId
		local playerGui = Instance.new("PlayerGui")
		playerGui.Name = "PlayerGui"
		playerGui.Parent = player
		player.Parent = players
		world.signal(players, "PlayerAdded"):Fire(player)
		return player
	end

	function world.spawnCharacter(player, position)
		local character = Instance.new("Model")
		character.Name = player.Name
		local root = Instance.new("Part")
		root.Name = "HumanoidRootPart"
		root.CFrame = roblox.CFrame.new(position)
		root.Parent = character
		character.PrimaryPart = root
		character.Parent = world.game:GetService("Workspace")
		world.characters[player] = character
		player.Character = character
		world.signal(player, "CharacterAdded"):Fire(character)
		return character
	end

	function world.despawnCharacter(player)
		local character = world.characters[player]
		if character then
			world.signal(player, "CharacterRemoving"):Fire(character)
			character:Destroy()
			world.characters[player] = nil
			-- Lune では参照を nil に戻せないので、消えたモデルが残る
		end
	end

	-- このプレイヤーの画面（クライアント）として動かす
	function world.setLocalPlayer(player)
		world.localPlayer = player
		if player then
			world.game:GetService("Players").LocalPlayer = player
		end
	end

	function world.removePlayer(player)
		local players = world.game:GetService("Players")
		world.despawnCharacter(player)
		world.signal(players, "PlayerRemoving"):Fire(player)
		player.Parent = nil
	end

	function world.close()
		for _, callback in world.closeCallbacks do
			task.spawn(callback)
		end
		world.advance(30)
	end

	-- 以後、代用メソッドはこの世界を見る
	function world.activate()
		current = world
	end
	world.activate()

	return world
end

return Harness
