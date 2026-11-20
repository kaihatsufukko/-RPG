--!strict
-- 竹林の地形まわりを用意し、竹を生やす場所を決める。
-- 地面とスポーン地点は default.project.json に置いてある（プレイヤーが落ちないよう、最初から存在させるため）。

local Lighting = game:GetService("Lighting")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local Workspace = game:GetService("Workspace")

local Shared = ReplicatedStorage:WaitForChild("Shared")
local Config = require(Shared.Config)

export type World = {
	normalPositions: { Vector3 },
	glowSlots: { Vector3 },
	starterPosition: Vector3,
	normalFolder: Folder,
	glowFolder: Folder,
}

local WorldBuilder = {}

-- 夕暮れにして、光る竹を見つけやすくする
local function setupLighting()
	Lighting.ClockTime = 18.4
	Lighting.Brightness = 2
	Lighting.Ambient = Color3.fromRGB(80, 90, 100)
	Lighting.OutdoorAmbient = Color3.fromRGB(120, 130, 150)
	Lighting.GlobalShadows = true

	local atmosphere = Instance.new("Atmosphere")
	atmosphere.Density = 0.32
	atmosphere.Offset = 0.2
	atmosphere.Color = Color3.fromRGB(190, 200, 215)
	atmosphere.Decay = Color3.fromRGB(90, 110, 130)
	atmosphere.Haze = 1.2
	atmosphere.Parent = Lighting
end

-- 竹林の外に落ちないよう、見えない壁で囲む
local function buildWalls(parent: Instance)
	local half = Config.Grove.HalfSize
	local height = 60
	local thickness = 4
	local walls = {
		{ Vector3.new(half * 2, height, thickness), Vector3.new(0, height / 2, half) },
		{ Vector3.new(half * 2, height, thickness), Vector3.new(0, height / 2, -half) },
		{ Vector3.new(thickness, height, half * 2), Vector3.new(half, height / 2, 0) },
		{ Vector3.new(thickness, height, half * 2), Vector3.new(-half, height / 2, 0) },
	}
	for index, wall in walls do
		local part = Instance.new("Part")
		part.Name = "Wall" .. index
		part.Size = wall[1]
		part.Position = wall[2]
		part.Anchored = true
		part.Transparency = 1
		part.CanQuery = false
		part.CanTouch = false
		part.CastShadow = false
		part.Parent = parent
	end
end

-- 空き地を避け、互いに近すぎない点をばらまく
local function scatter(count: number, rng: Random): { Vector3 }
	local grove = Config.Grove
	local points: { Vector3 } = {}
	local minSquared = grove.MinSpacing * grove.MinSpacing

	for _ = 1, count * 80 do
		if #points >= count then
			break
		end
		local angle = rng:NextNumber(0, math.pi * 2)
		local distance = math.sqrt(rng:NextNumber()) * grove.Radius
		if distance >= grove.ClearingRadius then
			local x = math.cos(angle) * distance
			local z = math.sin(angle) * distance
			local ok = true
			for _, other in points do
				local dx = other.X - x
				local dz = other.Z - z
				if dx * dx + dz * dz < minSquared then
					ok = false
					break
				end
			end
			if ok then
				table.insert(points, Vector3.new(x, 0, z))
			end
		end
	end
	return points
end

function WorldBuilder.build(): World
	local grove = Config.Grove
	local rng = Random.new(grove.Seed)

	setupLighting()

	local root = Instance.new("Folder")
	root.Name = "Bamboo"

	local normalFolder = Instance.new("Folder")
	normalFolder.Name = "Normal"
	normalFolder.Parent = root

	local glowFolder = Instance.new("Folder")
	glowFolder.Name = "Glowing"
	glowFolder.Parent = root

	buildWalls(root)
	root.Parent = Workspace

	local points = scatter(grove.GlowSlotCount + grove.NormalCount, rng)
	local glowSlots: { Vector3 } = {}
	local normalPositions: { Vector3 } = {}
	for index, point in points do
		if index <= grove.GlowSlotCount then
			table.insert(glowSlots, point)
		else
			table.insert(normalPositions, point)
		end
	end

	return {
		normalPositions = normalPositions,
		glowSlots = glowSlots,
		-- スポーン地点の正面。最初の1体をすぐ手に入れられるようにする。
		starterPosition = Vector3.new(0, 0, -12),
		normalFolder = normalFolder,
		glowFolder = glowFolder,
	}
end

return WorldBuilder
