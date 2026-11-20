--!strict
-- クライアントの入口。サーバーから状態を受け取り、画面を組み立てる。

local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")

local Shared = ReplicatedStorage:WaitForChild("Shared")
local Types = require(Shared.Types)

local BambooClient = require(script.BambooClient)
local CharacterPanel = require(script.CharacterPanel)
local ClientState = require(script.ClientState)
local Hud = require(script.Hud)
local Reveal = require(script.Reveal)

local player = Players.LocalPlayer
local playerGui = player:WaitForChild("PlayerGui")

local remotes = ReplicatedStorage:WaitForChild("Remotes")
local getState = remotes:WaitForChild("GetState") :: RemoteFunction
local equipRemote = remotes:WaitForChild("Equip") :: RemoteEvent
local feedRemote = remotes:WaitForChild("Feed") :: RemoteEvent
local stateChanged = remotes:WaitForChild("StateChanged") :: RemoteEvent
local characterObtained = remotes:WaitForChild("CharacterObtained") :: RemoteEvent
local glowCut = remotes:WaitForChild("GlowCut") :: RemoteEvent

local gui = Instance.new("ScreenGui")
gui.Name = "TaketoriGui"
gui.ResetOnSpawn = false
gui.ZIndexBehavior = Enum.ZIndexBehavior.Sibling
gui.Parent = playerGui

Reveal.start(gui)
BambooClient.start()

stateChanged.OnClientEvent:Connect(function(snapshot: Types.Snapshot)
	ClientState.set(snapshot)
end)
characterObtained.OnClientEvent:Connect(function(info: Types.ObtainedInfo)
	Reveal.show(info)
end)
glowCut.OnClientEvent:Connect(function(id: number)
	BambooClient.markCut(id)
end)

-- サーバー側の読み込みが終わるまで、少し待ちながら取りに行く
local function fetchInitialState(): Types.InitialState?
	for _ = 1, 5 do
		local ok, result = pcall(function()
			return getState:InvokeServer()
		end)
		if ok and typeof(result) == "table" then
			return result :: Types.InitialState
		end
		task.wait(2)
	end
	return nil
end

local initial = fetchInitialState()
if initial then
	ClientState.set(initial.state)
	for _, id in initial.cutIds do
		BambooClient.markCut(id)
	end
end

local togglePanel = CharacterPanel.start(gui, equipRemote, feedRemote)
Hud.start(gui, togglePanel)
