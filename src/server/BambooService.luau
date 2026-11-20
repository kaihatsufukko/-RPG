--!strict
-- 竹を生やす、切る、生え直す。
-- 普通の竹：サーバー全体で共有。切ると竹材がもらえ、しばらくすると生え直す。
-- 光る竹　：全員に見え、各プレイヤーが1回ずつ切れる。時間が来ると別の場所に生え直す。

local Players = game:GetService("Players")
local ProximityPromptService = game:GetService("ProximityPromptService")
local ReplicatedStorage = game:GetService("ReplicatedStorage")

local Shared = ReplicatedStorage:WaitForChild("Shared")
local Areas = require(Shared.Areas)
local Config = require(Shared.Config)
local Rarities = require(Shared.Rarities)
local Roll = require(Shared.Roll)

local BambooModels = require(script.Parent.BambooModels)
local CharacterService = require(script.Parent.CharacterService)
local DataService = require(script.Parent.DataService)
local Remotes = require(script.Parent.Remotes)
local StateSync = require(script.Parent.StateSync)
local WorldBuilder = require(script.Parent.WorldBuilder)

type World = WorldBuilder.World

type NormalState = {
	bamboo: BambooModels.NormalBamboo,
	cut: boolean,
}

type GlowState = {
	id: number,
	model: Model,
	prompt: ProximityPrompt,
	rarity: number,
	slotIndex: number, -- 0 はスポーン地点そばの固定の竹
	cutBy: { [number]: boolean }, -- UserId → 切ったか
	expiresAt: number,
	shortened: boolean,
}

local AREA_ID = 1
local REACH_MARGIN = 8

local BambooService = {}

local rng = Random.new()
local world: World
local normalByPrompt: { [ProximityPrompt]: NormalState } = {}
local glowByPrompt: { [ProximityPrompt]: GlowState } = {}
local activeGlow: { GlowState } = {}
local slotTaken: { [number]: boolean } = {}
local nextGlowId = 0

local function withinReach(player: Player, prompt: ProximityPrompt): boolean
	local character = player.Character
	local root = if character then character:FindFirstChild("HumanoidRootPart") else nil
	local parent = prompt.Parent
	if not root or not root:IsA("BasePart") or not parent or not parent:IsA("BasePart") then
		return false
	end
	return (root.CFrame.Position - parent.CFrame.Position).Magnitude <= prompt.MaxActivationDistance + REACH_MARGIN
end

---------------------------------------------------------------------
-- 普通の竹
---------------------------------------------------------------------

local function setNormalStanding(state: NormalState, standing: boolean)
	state.cut = not standing
	state.bamboo.stalk.Transparency = if standing then 0 else 1
	state.bamboo.leaves.Transparency = if standing then BambooModels.LEAVES_TRANSPARENCY else 1
	state.bamboo.prompt.Enabled = standing
end

local function cutNormal(player: Player, state: NormalState)
	local profile = DataService.get(player)
	if state.cut or not profile or not withinReach(player, state.bamboo.prompt) then
		return
	end

	setNormalStanding(state, false)
	profile.data.bamboo += rng:NextInteger(Config.Normal.YieldMin, Config.Normal.YieldMax)
	profile.data.stats.normalCut += 1
	StateSync.push(player)

	task.delay(Config.Normal.RegrowSeconds, setNormalStanding, state, true)
end

---------------------------------------------------------------------
-- 光る竹
---------------------------------------------------------------------

local function rollRarity(): number
	local area = Areas.get(AREA_ID)
	assert(area, "area not found")
	local weights = {}
	for index, entry in area.glowWeights do
		weights[index] = entry.weight
	end
	return area.glowWeights[Roll.weightedIndex(weights, rng:NextNumber())].rarity
end

local function spawnGlow(position: Vector3, rarityId: number, slotIndex: number)
	local rarity = Rarities.get(rarityId)
	assert(rarity, "rarity not found")

	nextGlowId += 1
	local bamboo = BambooModels.glowing(position, rarity, nextGlowId, rng)
	local state: GlowState = {
		id = nextGlowId,
		model = bamboo.model,
		prompt = bamboo.prompt,
		rarity = rarityId,
		slotIndex = slotIndex,
		cutBy = {},
		expiresAt = os.clock() + Config.Glow.LifetimeSeconds,
		shortened = false,
	}
	glowByPrompt[bamboo.prompt] = state
	table.insert(activeGlow, state)
	if slotIndex > 0 then
		slotTaken[slotIndex] = true
	end
	bamboo.model.Parent = world.glowFolder
end

local function spawnStarter()
	local area = Areas.get(AREA_ID)
	assert(area, "area not found")
	spawnGlow(world.starterPosition, area.starterRarity, 0)
end

-- 空いている候補地から1つ選んで生やす。avoid は直前まで生えていた場所。
local function spawnAtRandomSlot(avoid: number)
	local free = {}
	for index in world.glowSlots do
		if not slotTaken[index] and index ~= avoid then
			table.insert(free, index)
		end
	end
	if #free == 0 then
		return
	end
	local slotIndex = free[rng:NextInteger(1, #free)]
	spawnGlow(world.glowSlots[slotIndex], rollRarity(), slotIndex)
end

local function despawnGlow(state: GlowState)
	glowByPrompt[state.prompt] = nil
	if state.slotIndex > 0 then
		slotTaken[state.slotIndex] = nil
	end
	state.model:Destroy()
end

local function everyoneHasCut(state: GlowState): boolean
	local players = Players:GetPlayers()
	if #players == 0 then
		return false
	end
	for _, player in players do
		if not state.cutBy[player.UserId] then
			return false
		end
	end
	return true
end

local function cutGlow(player: Player, state: GlowState)
	if state.cutBy[player.UserId] or state.model.Parent == nil then
		return
	end
	local profile = DataService.get(player)
	if not profile or not withinReach(player, state.prompt) then
		return
	end
	if not CharacterService.rollAndGrant(player, AREA_ID, state.rarity) then
		return
	end

	state.cutBy[player.UserId] = true
	profile.data.stats.glowingCut += 1
	Remotes.GlowCut:FireClient(player, state.id)
end

local function updateGlow()
	local now = os.clock()
	for index = #activeGlow, 1, -1 do
		local state = activeGlow[index]
		if now >= state.expiresAt then
			table.remove(activeGlow, index)
			despawnGlow(state)
			if state.slotIndex == 0 then
				spawnStarter()
			else
				spawnAtRandomSlot(state.slotIndex)
			end
		elseif not state.shortened and everyoneHasCut(state) then
			state.shortened = true
			state.expiresAt = math.min(state.expiresAt, now + Config.Glow.RegrowAfterAllCutSeconds)
		end
	end
end

---------------------------------------------------------------------

-- このプレイヤーがすでに切った、今も生えている光る竹の id
function BambooService.cutIdsFor(player: Player): { number }
	local ids = {}
	for _, state in activeGlow do
		if state.cutBy[player.UserId] then
			table.insert(ids, state.id)
		end
	end
	return ids
end

function BambooService.start(builtWorld: World)
	world = builtWorld

	local layoutRng = Random.new(Config.Grove.Seed + 1)
	for _, position in world.normalPositions do
		local bamboo = BambooModels.normal(position, layoutRng)
		normalByPrompt[bamboo.prompt] = { bamboo = bamboo, cut = false }
		bamboo.model.Parent = world.normalFolder
	end

	spawnStarter()
	for _ = 1, math.min(Config.Glow.ActiveCount, #world.glowSlots) do
		spawnAtRandomSlot(0)
	end

	ProximityPromptService.PromptTriggered:Connect(function(prompt, player)
		local normal = normalByPrompt[prompt]
		if normal then
			cutNormal(player, normal)
			return
		end
		local glow = glowByPrompt[prompt]
		if glow then
			cutGlow(player, glow)
		end
	end)

	task.spawn(function()
		while true do
			task.wait(1)
			updateGlow()
		end
	end)
end

return BambooService
