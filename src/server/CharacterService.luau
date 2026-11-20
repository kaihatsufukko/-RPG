--!strict
-- キャラの入手、育成、連れ歩きの切り替え。判定はすべてここ（サーバー）で行う。

local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")

local Shared = ReplicatedStorage:WaitForChild("Shared")
local Characters = require(Shared.Characters)
local Config = require(Shared.Config)
local Leveling = require(Shared.Leveling)
local Roll = require(Shared.Roll)
local Types = require(Shared.Types)

local CompanionService = require(script.Parent.CompanionService)
local DataService = require(script.Parent.DataService)
local Remotes = require(script.Parent.Remotes)
local StateSync = require(script.Parent.StateSync)

type ObtainedInfo = Types.ObtainedInfo

local CharacterService = {}

local rng = Random.new()
local lastRequest: { [Player]: number } = {}

-- 連打や不正な連続要求をはじく
local function allowRequest(player: Player): boolean
	local now = os.clock()
	local last = lastRequest[player]
	if last and now - last < Config.RequestCooldownSeconds then
		return false
	end
	lastRequest[player] = now
	return true
end

-- キャラを1体渡す。持っていれば絆のかけらになる。
function CharacterService.grant(player: Player, charId: string): boolean
	local profile = DataService.get(player)
	if not profile or not Characters.byId[charId] then
		return false
	end

	local data = profile.data
	local state = data.characters[charId]
	local isNew = state == nil
	if state then
		state.shards += 1
	else
		state = { level = 1, exp = 0, shards = 0 }
		data.characters[charId] = state
	end

	-- 最初の1体は自動で連れていく
	if isNew and data.equipped == nil then
		data.equipped = charId
		CompanionService.refresh(player)
	end

	local info: ObtainedInfo = { id = charId, isNew = isNew, shards = state.shards }
	Remotes.CharacterObtained:FireClient(player, info)
	StateSync.push(player)
	return true
end

-- 光る竹を切ったときの抽選
function CharacterService.rollAndGrant(player: Player, area: number, rarity: number): boolean
	local pool = Characters.pool(area, rarity)
	if #pool == 0 then
		warn(`[CharacterService] エリア{area}・レア度{rarity}のキャラがいません`)
		return false
	end
	local weights = table.create(#pool, 1)
	local index = Roll.weightedIndex(weights, rng:NextNumber())
	return CharacterService.grant(player, pool[index].id)
end

-- 経験値を足して、レベルが上がったら見た目も更新する
local function addExp(player: Player, charId: string, amount: number): boolean
	local profile = DataService.get(player)
	local state = if profile then profile.data.characters[charId] else nil
	if not profile or not state or state.level >= Config.MaxLevel then
		return false
	end

	local level, exp, gained = Leveling.addExp(state.level, state.exp, amount, Config.MaxLevel)
	state.level = level
	state.exp = exp
	if gained > 0 and profile.data.equipped == charId then
		CompanionService.refresh(player)
	end
	return true
end

local function onEquip(player: Player, charId: unknown)
	if not allowRequest(player) or typeof(charId) ~= "string" then
		return
	end
	local profile = DataService.get(player)
	if not profile then
		return
	end

	local data = profile.data
	if charId == "" then
		data.equipped = nil
	elseif data.characters[charId] and Characters.byId[charId] then
		data.equipped = charId
	else
		return
	end

	CompanionService.refresh(player)
	StateSync.push(player)
end

local function onFeed(player: Player, charId: unknown, requested: unknown)
	if not allowRequest(player) or typeof(charId) ~= "string" or typeof(requested) ~= "number" then
		return
	end
	if requested ~= requested or requested < 1 then
		return
	end
	local profile = DataService.get(player)
	local state = if profile then profile.data.characters[charId] else nil
	if not profile or not state then
		return
	end

	local data = profile.data
	local remainingExp = Leveling.expToMax(state.level, state.exp, Config.MaxLevel)
	local amount = math.clamp(math.floor(requested), 1, Config.MaxFeedPerRequest)
	amount = math.min(amount, data.bamboo, math.ceil(remainingExp / Config.ExpPerBamboo))
	if amount <= 0 then
		return
	end

	data.bamboo -= amount
	addExp(player, charId, amount * Config.ExpPerBamboo)
	StateSync.push(player)
end

function CharacterService.start()
	Remotes.Equip.OnServerEvent:Connect(onEquip)
	Remotes.Feed.OnServerEvent:Connect(onFeed)

	Players.PlayerRemoving:Connect(function(player)
		lastRequest[player] = nil
	end)

	-- 連れ歩いているキャラに、時間ごとに経験値を入れる
	task.spawn(function()
		while true do
			task.wait(Config.CompanionTickSeconds)
			for _, player in Players:GetPlayers() do
				local profile = DataService.get(player)
				local equipped = if profile then profile.data.equipped else nil
				if equipped and player.Character and addExp(player, equipped, Config.CompanionExpPerTick) then
					StateSync.push(player)
				end
			end
		end
	end)
end

return CharacterService
