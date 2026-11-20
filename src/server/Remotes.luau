--!strict
-- サーバーとクライアントの通信口をまとめて作る。

local ReplicatedStorage = game:GetService("ReplicatedStorage")

local folder = Instance.new("Folder")
folder.Name = "Remotes"

local function event(name: string): RemoteEvent
	local remote = Instance.new("RemoteEvent")
	remote.Name = name
	remote.Parent = folder
	return remote
end

local function func(name: string): RemoteFunction
	local remote = Instance.new("RemoteFunction")
	remote.Name = name
	remote.Parent = folder
	return remote
end

local Remotes = {
	-- クライアント → サーバー
	GetState = func("GetState"),
	Equip = event("Equip"),
	Feed = event("Feed"),

	-- サーバー → クライアント
	StateChanged = event("StateChanged"),
	CharacterObtained = event("CharacterObtained"),
	GlowCut = event("GlowCut"),
}

folder.Parent = ReplicatedStorage

return Remotes
