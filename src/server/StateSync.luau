--!strict
-- プレイヤーの状態をクライアントに送る。

local ReplicatedStorage = game:GetService("ReplicatedStorage")

local Shared = ReplicatedStorage:WaitForChild("Shared")
local Types = require(Shared.Types)

local DataService = require(script.Parent.DataService)
local Remotes = require(script.Parent.Remotes)

type Snapshot = Types.Snapshot
type CharacterState = Types.CharacterState

local StateSync = {}

function StateSync.snapshot(player: Player): Snapshot?
	local profile = DataService.get(player)
	if not profile then
		return nil
	end

	local data = profile.data
	local characters: { [string]: CharacterState } = {}
	for id, state in data.characters do
		characters[id] = { level = state.level, exp = state.exp, shards = state.shards }
	end

	return {
		bamboo = data.bamboo,
		characters = characters,
		equipped = data.equipped,
		stats = { glowingCut = data.stats.glowingCut, normalCut = data.stats.normalCut },
		saveEnabled = profile.saveEnabled,
	}
end

function StateSync.push(player: Player)
	local snapshot = StateSync.snapshot(player)
	if snapshot then
		Remotes.StateChanged:FireClient(player, snapshot)
	end
end

return StateSync
