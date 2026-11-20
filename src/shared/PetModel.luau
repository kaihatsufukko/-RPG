--!strict
-- キャラの仮モデル（丸い体と頭のデフォルメ）を組み立てる。
-- 本番のモデルができたら、この build を差し替える。

local Characters = require(script.Parent.Characters)

type CharacterDef = Characters.CharacterDef

local PetModel = {}

local function toColor(c: { number }): Color3
	return Color3.fromRGB(c[1], c[2], c[3])
end

local function makePart(name: string, size: Vector3, color: Color3, ball: boolean): Part
	local part = Instance.new("Part")
	part.Name = name
	part.Shape = if ball then Enum.PartType.Ball else Enum.PartType.Block
	part.Size = size
	part.Color = color
	part.Material = Enum.Material.SmoothPlastic
	part.TopSurface = Enum.SurfaceType.Smooth
	part.BottomSurface = Enum.SurfaceType.Smooth
	part.CanCollide = false
	part.CanQuery = false
	part.CanTouch = false
	part.CastShadow = false
	part.Massless = true
	return part
end

local function attach(model: Model, body: Part, part: Part, offset: CFrame)
	part.CFrame = body.CFrame * offset
	local weld = Instance.new("WeldConstraint")
	weld.Part0 = body
	weld.Part1 = part
	weld.Parent = part
	part.Parent = model
end

-- レベルに応じた大きさ（Lv1 で 0.85 倍、最大で 1.2 倍）
function PetModel.scaleFor(level: number, maxLevel: number): number
	local t = math.clamp((level - 1) / math.max(1, maxLevel - 1), 0, 1)
	return 0.85 + 0.35 * t
end

function PetModel.build(def: CharacterDef): Model
	local bodyColor = toColor(def.bodyColor)
	local accentColor = toColor(def.accentColor)
	local black = Color3.fromRGB(25, 25, 30)

	local model = Instance.new("Model")
	model.Name = def.id

	local body = makePart("Body", Vector3.new(2, 2, 2), bodyColor, true)
	body.Massless = false
	body.CFrame = CFrame.new(0, 0, 0)
	body.Parent = model
	model.PrimaryPart = body

	-- 顔は -Z の向き
	local headOffset = CFrame.new(0, 1.65, -0.1)
	attach(model, body, makePart("Head", Vector3.new(2.3, 2.3, 2.3), bodyColor, true), headOffset)
	attach(model, body, makePart("Belly", Vector3.new(1.35, 1.35, 1.35), accentColor, true), CFrame.new(0, -0.1, -0.5))
	attach(model, body, makePart("EyeL", Vector3.new(0.36, 0.36, 0.36), black, true), headOffset * CFrame.new(-0.48, 0.15, -1.02))
	attach(model, body, makePart("EyeR", Vector3.new(0.36, 0.36, 0.36), black, true), headOffset * CFrame.new(0.48, 0.15, -1.02))

	if def.ears == "round" then
		attach(model, body, makePart("EarL", Vector3.new(0.85, 0.85, 0.85), accentColor, true), headOffset * CFrame.new(-0.85, 0.95, 0))
		attach(model, body, makePart("EarR", Vector3.new(0.85, 0.85, 0.85), accentColor, true), headOffset * CFrame.new(0.85, 0.95, 0))
	elseif def.ears == "long" then
		attach(model, body, makePart("EarL", Vector3.new(0.45, 1.7, 0.3), bodyColor, false), headOffset * CFrame.new(-0.45, 1.7, 0) * CFrame.Angles(0, 0, math.rad(8)))
		attach(model, body, makePart("EarR", Vector3.new(0.45, 1.7, 0.3), bodyColor, false), headOffset * CFrame.new(0.45, 1.7, 0) * CFrame.Angles(0, 0, math.rad(-8)))
	elseif def.ears == "pointy" then
		attach(model, body, makePart("EarL", Vector3.new(0.6, 0.95, 0.3), accentColor, false), headOffset * CFrame.new(-0.7, 1.15, 0) * CFrame.Angles(0, 0, math.rad(25)))
		attach(model, body, makePart("EarR", Vector3.new(0.6, 0.95, 0.3), accentColor, false), headOffset * CFrame.new(0.7, 1.15, 0) * CFrame.Angles(0, 0, math.rad(-25)))
	end

	local billboard = Instance.new("BillboardGui")
	billboard.Name = "NameTag"
	billboard.Size = UDim2.fromOffset(160, 36)
	billboard.StudsOffsetWorldSpace = Vector3.new(0, 4.4, 0)
	billboard.MaxDistance = 70
	billboard.Adornee = body
	billboard.Parent = body

	local label = Instance.new("TextLabel")
	label.Name = "Label"
	label.Size = UDim2.fromScale(1, 1)
	label.BackgroundTransparency = 1
	label.Font = Enum.Font.GothamBold
	label.TextSize = 18
	label.TextColor3 = Color3.fromRGB(255, 255, 255)
	label.TextStrokeTransparency = 0.3
	label.Text = def.name
	label.Parent = billboard

	return model
end

function PetModel.setLabel(model: Model, text: string)
	local body = model.PrimaryPart
	if not body then
		return
	end
	local billboard = body:FindFirstChild("NameTag")
	local label = if billboard then billboard:FindFirstChild("Label") else nil
	if label and label:IsA("TextLabel") then
		label.Text = text
	end
end

return PetModel
