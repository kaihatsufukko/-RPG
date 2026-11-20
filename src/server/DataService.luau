--!strict
-- プレイヤーのデータの読み込みと保存。
-- 試作ではセッション固定（2つのサーバーからの同時書き込み防止）は入れていない。

local DataStoreService = game:GetService("DataStoreService")
local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local RunService = game:GetService("RunService")

local Shared = ReplicatedStorage:WaitForChild("Shared")
local Characters = require(Shared.Characters)
local Config = require(Shared.Config)
local Types = require(Shared.Types)

type PlayerData = Types.PlayerData
type CharacterState = Types.CharacterState

export type Profile = {
	data: PlayerData,
	saveEnabled: boolean,
}

local DATA_VERSION = 1
local ATTEMPTS = 3

local DataService = {}

local profiles: { [Player]: Profile } = {}
local store: DataStore? = nil

do
	local ok, result = pcall(function()
		return DataStoreService:GetDataStore(Config.DataStoreName)
	end)
	if ok then
		store = result
	else
		warn("[DataService] DataStore を使えません:", result)
	end
end

local function keyFor(player: Player): string
	return "player_" .. tostring(player.UserId)
end

local function newData(): PlayerData
	return {
		version = DATA_VERSION,
		bamboo = 0,
		characters = {},
		equipped = nil,
		stats = { glowingCut = 0, normalCut = 0 },
	}
end

local function wholeNumber(value: any, min: number, max: number, fallback: number): number
	if typeof(value) ~= "number" or value ~= value then
		return fallback
	end
	return math.clamp(math.floor(value), min, max)
end

-- 保存されていた値を、今の形に整える。壊れた値や古い形は既定値で埋める。
local function reconcile(raw: any): PlayerData
	local data = newData()
	if typeof(raw) ~= "table" then
		return data
	end

	data.bamboo = wholeNumber(raw.bamboo, 0, 1e9, 0)

	if typeof(raw.characters) == "table" then
		for id, saved in raw.characters do
			if typeof(id) == "string" and typeof(saved) == "table" then
				local level = wholeNumber(saved.level, 1, Config.MaxLevel, 1)
				data.characters[id] = {
					level = level,
					exp = if level >= Config.MaxLevel then 0 else wholeNumber(saved.exp, 0, 1e9, 0),
					shards = wholeNumber(saved.shards, 0, 1e9, 0),
				}
			end
		end
	end

	if typeof(raw.equipped) == "string" and data.characters[raw.equipped] and Characters.byId[raw.equipped] then
		data.equipped = raw.equipped
	end

	if typeof(raw.stats) == "table" then
		data.stats.glowingCut = wholeNumber(raw.stats.glowingCut, 0, 1e9, 0)
		data.stats.normalCut = wholeNumber(raw.stats.normalCut, 0, 1e9, 0)
	end

	return data
end

-- 読み込む。失敗したら nil（呼び出し側でプレイヤーを退出させる）。
function DataService.load(player: Player): Profile?
	local currentStore = store
	local loaded = false
	local raw: any = nil

	if currentStore then
		for attempt = 1, ATTEMPTS do
			local ok, result = pcall(function()
				return currentStore:GetAsync(keyFor(player))
			end)
			if ok then
				loaded = true
				raw = result
				break
			end
			warn(`[DataService] 読み込み失敗 {attempt}/{ATTEMPTS}:`, result)
			if RunService:IsStudio() then
				break
			end
			task.wait(attempt * 2)
		end
	end

	if not player:IsDescendantOf(Players) then
		return nil
	end

	local profile: Profile
	if loaded then
		profile = { data = reconcile(raw), saveEnabled = true }
	elseif RunService:IsStudio() then
		-- Studio で API を有効にしていないとき。保存なしで遊べるようにする。
		warn("[DataService] 保存なしで開始します（Studio のテスト）")
		profile = { data = newData(), saveEnabled = false }
	else
		return nil
	end

	profiles[player] = profile
	return profile
end

function DataService.get(player: Player): Profile?
	return profiles[player]
end

-- 読み込みが終わるまで待つ
function DataService.waitFor(player: Player, timeout: number): Profile?
	local deadline = os.clock() + timeout
	while os.clock() < deadline and player:IsDescendantOf(Players) do
		local profile = profiles[player]
		if profile then
			return profile
		end
		task.wait(0.1)
	end
	return profiles[player]
end

function DataService.save(player: Player): boolean
	local profile = profiles[player]
	local currentStore = store
	if not profile or not profile.saveEnabled or not currentStore then
		return false
	end

	local data = profile.data
	for attempt = 1, ATTEMPTS do
		local ok, result = pcall(function()
			currentStore:SetAsync(keyFor(player), data, { player.UserId })
		end)
		if ok then
			return true
		end
		warn(`[DataService] 保存失敗 {attempt}/{ATTEMPTS}:`, result)
		task.wait(attempt)
	end
	return false
end

-- 退出時：保存してから手放す
function DataService.release(player: Player)
	DataService.save(player)
	profiles[player] = nil
end

function DataService.start()
	task.spawn(function()
		while true do
			task.wait(Config.AutosaveSeconds)
			for player in profiles do
				task.spawn(DataService.save, player)
			end
		end
	end)

	game:BindToClose(function()
		local pending = 0
		for player in profiles do
			pending += 1
			task.spawn(function()
				DataService.save(player)
				pending -= 1
			end)
		end
		local deadline = os.clock() + 20
		while pending > 0 and os.clock() < deadline do
			task.wait(0.1)
		end
	end)
end

return DataService
