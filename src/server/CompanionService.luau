--!strict
-- 連れているキャラをプレイヤーの後ろに付いて来させる。

local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local Workspace = game:GetService("Workspace")

local Shared = ReplicatedStorage:WaitForChild("Shared")
local Characters = require(Shared.Characters)
local Config = require(Shared.Config)
local PetModel = require(Shared.PetModel)

local DataService = require(script.Parent.DataService)

type Pet = {
	model: Model,
	charId: string,
	followAttachment: Attachment,
}

-- プレイヤーから見た、キャラの定位置（右うしろ、足もと）
local FOLLOW_OFFSET = Vector3.new(3.2, -1.6, 3.2)

local CompanionService = {}

local pets: { [Player]: Pet } = {}
local folder: Folder

local function remove(player: Player)
	local pet = pets[player]
	if pet then
		pets[player] = nil
		pet.model:Destroy()
		pet.followAttachment:Destroy()
	end
end

local function spawnPet(player: Player, charId: string, root: BasePart): Pet?
	local def = Characters.byId[charId]
	if not def then
		return nil
	end

	local model = PetModel.build(def)
	local body = model.PrimaryPart
	if not body then
		model:Destroy()
		return nil
	end

	local followAttachment = Instance.new("Attachment")
	followAttachment.Name = "CompanionFollow"
	followAttachment.Position = FOLLOW_OFFSET
	followAttachment.Parent = root

	local bodyAttachment = Instance.new("Attachment")
	bodyAttachment.Name = "CompanionBody"
	bodyAttachment.Parent = body

	local alignPosition = Instance.new("AlignPosition")
	alignPosition.Attachment0 = bodyAttachment
	alignPosition.Attachment1 = followAttachment
	alignPosition.MaxForce = 1e6
	alignPosition.MaxVelocity = 80
	alignPosition.Responsiveness = 18
	alignPosition.Parent = body

	local alignOrientation = Instance.new("AlignOrientation")
	alignOrientation.Attachment0 = bodyAttachment
	alignOrientation.Attachment1 = followAttachment
	alignOrientation.MaxTorque = 1e6
	alignOrientation.Responsiveness = 12
	alignOrientation.Parent = body

	model:PivotTo(root.CFrame * CFrame.new(FOLLOW_OFFSET))
	model.Parent = folder

	-- 動きをなめらかにするため、物理の計算を持ち主のクライアントに任せる
	pcall(function()
		body:SetNetworkOwner(player)
	end)

	return { model = model, charId = charId, followAttachment = followAttachment }
end

-- データに合わせて、連れているキャラを作り直す／表示を更新する
function CompanionService.refresh(player: Player)
	local profile = DataService.get(player)
	local character = player.Character
	local root = if character then character:FindFirstChild("HumanoidRootPart") else nil
	local equipped = if profile then profile.data.equipped else nil
	local state = if profile and equipped then profile.data.characters[equipped] else nil

	-- 連れていない、またはプレイヤーの体が世界にいない（復活待ちなど）ときは出さない
	if not profile or not equipped or not state or not root or not root:IsA("BasePart") or not root:IsDescendantOf(Workspace) then
		remove(player)
		return
	end

	local pet = pets[player]
	if pet and (pet.charId ~= equipped or pet.model.Parent == nil or pet.followAttachment.Parent ~= root) then
		remove(player)
		pet = nil
	end

	if not pet then
		local created = spawnPet(player, equipped, root)
		if not created then
			return
		end
		pets[player] = created
		pet = created
	end

	local def = Characters.byId[equipped]
	if def then
		PetModel.setLabel(pet.model, `{def.name}  Lv {state.level}`)
	end
	pet.model:ScaleTo(PetModel.scaleFor(state.level, Config.MaxLevel))
end

local function onCharacterAdded(player: Player, character: Model)
	local root = character:WaitForChild("HumanoidRootPart", 10)
	if root and player.Character == character then
		CompanionService.refresh(player)
	end
end

local function onPlayerAdded(player: Player)
	player.CharacterAdded:Connect(function(character)
		onCharacterAdded(player, character)
	end)
	player.CharacterRemoving:Connect(function()
		remove(player)
	end)
	local character = player.Character
	if character then
		task.spawn(onCharacterAdded, player, character)
	end
end

function CompanionService.start()
	folder = Instance.new("Folder")
	folder.Name = "Companions"
	folder.Parent = Workspace

	Players.PlayerAdded:Connect(onPlayerAdded)
	Players.PlayerRemoving:Connect(remove)
	for _, player in Players:GetPlayers() do
		onPlayerAdded(player)
	end
end

return CompanionService
