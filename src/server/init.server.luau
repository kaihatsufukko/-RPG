--!strict
-- サーバーの入口。各サービスを順に立ち上げる。

local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")

local Shared = ReplicatedStorage:WaitForChild("Shared")
local Strings = require(Shared.Strings)
local Types = require(Shared.Types)

local BambooService = require(script.BambooService)
local CharacterService = require(script.CharacterService)
local CompanionService = require(script.CompanionService)
local DataService = require(script.DataService)
local Remotes = require(script.Remotes)
local StateSync = require(script.StateSync)
local WorldBuilder = require(script.WorldBuilder)

local LOAD_TIMEOUT = 20

local world = WorldBuilder.build()
CompanionService.start()
CharacterService.start()
BambooService.start(world)
DataService.start()

-- クライアントが起動時に、今の状態をまとめて受け取る
Remotes.GetState.OnServerInvoke = function(player: Player): Types.InitialState?
	local profile = DataService.waitFor(player, LOAD_TIMEOUT)
	local snapshot = if profile then StateSync.snapshot(player) else nil
	if not snapshot then
		return nil
	end
	return { state = snapshot, cutIds = BambooService.cutIdsFor(player) }
end

local function onPlayerAdded(player: Player)
	local profile = DataService.load(player)
	if not profile then
		if player:IsDescendantOf(Players) then
			player:Kick(Strings.KickLoadFailed)
		end
		return
	end
	CompanionService.refresh(player)
	StateSync.push(player)
end

Players.PlayerAdded:Connect(onPlayerAdded)
Players.PlayerRemoving:Connect(function(player)
	DataService.release(player)
end)
for _, player in Players:GetPlayers() do
	task.spawn(onPlayerAdded, player)
end
