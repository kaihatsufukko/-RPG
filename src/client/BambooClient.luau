--!strict
-- 自分が切った光る竹を、自分の画面でだけ「切り株」に見せる。
-- （ほかのプレイヤーにはまだ光って見えていて、それぞれ1回ずつ切れる）

local CollectionService = game:GetService("CollectionService")

local GLOW_TAG = "GlowingBamboo"

local BambooClient = {}

local cutIds: { [number]: boolean } = {}
local applied: { [Instance]: boolean } = {}

local function hide(instance: Instance)
	if instance:IsA("BasePart") then
		if instance.Name ~= "Stump" then
			instance.Transparency = 1
		end
	elseif instance:IsA("ProximityPrompt") then
		instance.Enabled = false
	elseif instance:IsA("PointLight") then
		instance.Enabled = false
	elseif instance:IsA("ParticleEmitter") then
		instance.Enabled = false
	end
end

local function applyCut(model: Instance)
	if applied[model] then
		return
	end
	applied[model] = true

	for _, descendant in model:GetDescendants() do
		hide(descendant)
	end
	-- あとから届いた部品にも同じ処理をする
	model.DescendantAdded:Connect(hide)
	model.Destroying:Connect(function()
		applied[model] = nil
	end)
end

local function check(model: Instance)
	local id = model:GetAttribute("BambooId")
	if typeof(id) == "number" and cutIds[id] then
		applyCut(model)
	end
end

function BambooClient.markCut(id: number)
	cutIds[id] = true
	for _, model in CollectionService:GetTagged(GLOW_TAG) do
		check(model)
	end
end

function BambooClient.start()
	CollectionService:GetInstanceAddedSignal(GLOW_TAG):Connect(check)
	for _, model in CollectionService:GetTagged(GLOW_TAG) do
		check(model)
	end
end

return BambooClient
