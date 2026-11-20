--!strict
-- 竹の見た目を組み立てる。
-- 竹はすり抜けられる（当たり判定なし）。密な竹林でも歩きやすく、カメラも引っかからない。

local ReplicatedStorage = game:GetService("ReplicatedStorage")

local Shared = ReplicatedStorage:WaitForChild("Shared")
local Config = require(Shared.Config)
local Rarities = require(Shared.Rarities)
local Strings = require(Shared.Strings)

type Rarity = Rarities.Rarity

local BambooModels = {}

BambooModels.GLOW_TAG = "GlowingBamboo"
BambooModels.LEAVES_TRANSPARENCY = 0.1

local STUMP_HEIGHT = 1.2
local GLOW_HEIGHT = 4

local function cylinder(name: string, height: number, diameter: number, color: Color3): Part
	local part = Instance.new("Part")
	part.Name = name
	part.Shape = Enum.PartType.Cylinder
	part.Size = Vector3.new(height, diameter, diameter) -- 円柱は X 軸が高さ
	part.Color = color
	part.Material = Enum.Material.SmoothPlastic
	part.TopSurface = Enum.SurfaceType.Smooth
	part.BottomSurface = Enum.SurfaceType.Smooth
	part.Anchored = true
	part.CanCollide = false
	part.CanTouch = false
	part.CastShadow = false
	return part
end

-- 根元 base から、高さ bottom〜bottom+height の位置に円柱を立てる
local function standing(base: CFrame, bottom: number, height: number): CFrame
	return base * CFrame.new(0, bottom + height / 2, 0) * CFrame.Angles(0, 0, math.rad(90))
end

local function leaves(base: CFrame, top: number, size: number, color: Color3): Part
	local part = Instance.new("Part")
	part.Name = "Leaves"
	part.Shape = Enum.PartType.Ball
	part.Size = Vector3.new(size, size, size)
	part.Color = color
	part.Material = Enum.Material.Grass
	part.Transparency = BambooModels.LEAVES_TRANSPARENCY
	part.Anchored = true
	part.CanCollide = false
	part.CanTouch = false
	part.CanQuery = false
	part.CastShadow = false
	part.CFrame = base * CFrame.new(0, top, 0)
	return part
end

local function prompt(objectText: string, holdSeconds: number, distance: number): ProximityPrompt
	local p = Instance.new("ProximityPrompt")
	p.ActionText = Strings.Cut
	p.ObjectText = objectText
	p.HoldDuration = holdSeconds
	p.MaxActivationDistance = distance
	p.RequiresLineOfSight = false
	return p
end

local function randomBase(position: Vector3, rng: Random): CFrame
	return CFrame.new(position)
		* CFrame.Angles(0, rng:NextNumber(0, math.pi * 2), 0)
		* CFrame.Angles(math.rad(rng:NextNumber(-3, 3)), 0, math.rad(rng:NextNumber(-3, 3)))
end

export type NormalBamboo = {
	model: Model,
	stalk: Part,
	leaves: Part,
	prompt: ProximityPrompt,
}

function BambooModels.normal(position: Vector3, rng: Random): NormalBamboo
	local base = randomBase(position, rng)
	local diameter = rng:NextNumber(0.8, 1.3)
	local height = rng:NextNumber(18, 30)
	local green = Color3.fromRGB(rng:NextInteger(84, 104), rng:NextInteger(138, 160), rng:NextInteger(60, 78))

	local model = Instance.new("Model")
	model.Name = "Bamboo"

	local stump = cylinder("Stump", STUMP_HEIGHT, diameter, green)
	stump.CFrame = standing(base, 0, STUMP_HEIGHT)
	stump.Parent = model

	local stalk = cylinder("Stalk", height - STUMP_HEIGHT, diameter, green)
	stalk.CFrame = standing(base, STUMP_HEIGHT, height - STUMP_HEIGHT)
	stalk.Parent = model

	local top = leaves(base, height, rng:NextNumber(5, 8), Color3.fromRGB(66, 124, 58))
	top.Parent = model

	local p = prompt(Strings.NormalBamboo, Config.Normal.HoldSeconds, Config.Normal.PromptDistance)
	p.Parent = stump

	model.PrimaryPart = stump
	return { model = model, stalk = stalk, leaves = top, prompt = p }
end

export type GlowingBamboo = {
	model: Model,
	prompt: ProximityPrompt,
}

function BambooModels.glowing(position: Vector3, rarity: Rarity, id: number, rng: Random): GlowingBamboo
	local base = CFrame.new(position) * CFrame.Angles(0, rng:NextNumber(0, math.pi * 2), 0)
	local diameter = 1.4
	local height = rng:NextNumber(24, 30)
	local green = Color3.fromRGB(96, 150, 70)
	local glowColor = Color3.fromRGB(rarity.color[1], rarity.color[2], rarity.color[3])

	local model = Instance.new("Model")
	model.Name = "GlowingBamboo"
	model.ModelStreamingMode = Enum.ModelStreamingMode.Atomic

	local stump = cylinder("Stump", STUMP_HEIGHT, diameter, green)
	stump.CFrame = standing(base, 0, STUMP_HEIGHT)
	stump.Parent = model

	local glow = cylinder("Glow", GLOW_HEIGHT, diameter + 0.3, glowColor)
	glow.Material = Enum.Material.Neon
	glow.CFrame = standing(base, STUMP_HEIGHT, GLOW_HEIGHT)
	glow.Parent = model

	local stalkBottom = STUMP_HEIGHT + GLOW_HEIGHT
	local stalk = cylinder("Stalk", height - stalkBottom, diameter, green)
	stalk.CFrame = standing(base, stalkBottom, height - stalkBottom)
	stalk.Parent = model

	local top = leaves(base, height, 7, Color3.fromRGB(66, 124, 58))
	top.Parent = model

	local light = Instance.new("PointLight")
	light.Color = glowColor
	light.Range = 26
	light.Brightness = 3
	light.Shadows = false
	light.Parent = glow

	local sparkles = Instance.new("ParticleEmitter")
	sparkles.Texture = "rbxasset://textures/particles/sparkles_main.dds"
	sparkles.Color = ColorSequence.new(glowColor)
	sparkles.LightEmission = 1
	sparkles.Size = NumberSequence.new(0.6)
	sparkles.Lifetime = NumberRange.new(1, 1.8)
	sparkles.Speed = NumberRange.new(1.5, 3)
	sparkles.SpreadAngle = Vector2.new(180, 180)
	sparkles.Rate = 12
	sparkles.Parent = glow

	local p = prompt(string.format(Strings.GlowingBamboo, rarity.name), rarity.holdSeconds, Config.Glow.PromptDistance)
	p.Parent = glow

	model.PrimaryPart = glow
	model:SetAttribute("BambooId", id)
	model:SetAttribute("Rarity", rarity.id)
	model:AddTag(BambooModels.GLOW_TAG)

	return { model = model, prompt = p }
end

return BambooModels
