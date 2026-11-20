--!strict
-- 光る竹を切ってキャラが生まれたときの演出。続けて出たら順番に見せる。

local ReplicatedStorage = game:GetService("ReplicatedStorage")
local TweenService = game:GetService("TweenService")

local Shared = ReplicatedStorage:WaitForChild("Shared")
local Characters = require(Shared.Characters)
local Rarities = require(Shared.Rarities)
local Strings = require(Shared.Strings)
local Types = require(Shared.Types)

local Ui = require(script.Parent.Ui)

type ObtainedInfo = Types.ObtainedInfo

local SHOW_SECONDS = 2.4

local Reveal = {}

local queue: { ObtainedInfo } = {}
local running = false
local skipRequested = false

local card: Frame
local stroke: UIStroke
local scale: UIScale
local swatch: Frame
local titleLabel: TextLabel
local starsLabel: TextLabel
local nameLabel: TextLabel

local function showOne(info: ObtainedInfo)
	local def = Characters.byId[info.id]
	if not def then
		return
	end
	local rarity = Rarities.get(def.rarity)
	local color = if rarity then Ui.color(rarity.color) else Ui.TEXT_COLOR

	stroke.Color = color
	swatch.BackgroundColor3 = Ui.color(def.bodyColor)
	titleLabel.Text = if info.isNew then Strings.RevealNew else Strings.RevealDuplicate
	starsLabel.Text = if rarity then rarity.stars else ""
	starsLabel.TextColor3 = color
	nameLabel.Text = def.name

	skipRequested = false
	scale.Scale = 0.5
	card.Visible = true
	TweenService:Create(scale, TweenInfo.new(0.35, Enum.EasingStyle.Back, Enum.EasingDirection.Out), { Scale = 1 }):Play()

	local deadline = os.clock() + SHOW_SECONDS
	while os.clock() < deadline and not skipRequested do
		task.wait(0.05)
	end
	card.Visible = false
end

function Reveal.show(info: ObtainedInfo)
	table.insert(queue, info)
	if running then
		return
	end
	running = true
	task.spawn(function()
		while #queue > 0 do
			showOne(table.remove(queue, 1) :: ObtainedInfo)
			task.wait(0.15)
		end
		running = false
	end)
end

function Reveal.start(gui: ScreenGui)
	card = Ui.frame(gui, Ui.PANEL_COLOR, 18)
	card.Name = "Reveal"
	card.AnchorPoint = Vector2.new(0.5, 0.5)
	card.Position = UDim2.fromScale(0.5, 0.42)
	card.Size = UDim2.fromOffset(320, 190)
	card.ZIndex = 10
	card.Visible = false

	stroke = Instance.new("UIStroke")
	stroke.Thickness = 4
	stroke.Parent = card

	scale = Instance.new("UIScale")
	scale.Parent = card

	titleLabel = Ui.label(card, "", 18)
	titleLabel.Position = UDim2.fromOffset(0, 12)
	titleLabel.Size = UDim2.new(1, 0, 0, 24)
	titleLabel.TextXAlignment = Enum.TextXAlignment.Center
	titleLabel.TextColor3 = Ui.SUBTLE_TEXT_COLOR
	titleLabel.ZIndex = 11

	swatch = Ui.frame(card, Ui.ROW_COLOR, 30)
	swatch.AnchorPoint = Vector2.new(0.5, 0)
	swatch.Position = UDim2.new(0.5, 0, 0, 42)
	swatch.Size = UDim2.fromOffset(60, 60)
	swatch.ZIndex = 11

	starsLabel = Ui.label(card, "", 20)
	starsLabel.Position = UDim2.fromOffset(0, 106)
	starsLabel.Size = UDim2.new(1, 0, 0, 24)
	starsLabel.TextXAlignment = Enum.TextXAlignment.Center
	starsLabel.ZIndex = 11

	nameLabel = Ui.label(card, "", 32)
	nameLabel.Position = UDim2.fromOffset(0, 132)
	nameLabel.Size = UDim2.new(1, 0, 0, 44)
	nameLabel.TextXAlignment = Enum.TextXAlignment.Center
	nameLabel.ZIndex = 11

	-- タップで閉じる
	local dismiss = Instance.new("TextButton")
	dismiss.Name = "Dismiss"
	dismiss.Size = UDim2.fromScale(1, 1)
	dismiss.BackgroundTransparency = 1
	dismiss.Text = ""
	dismiss.ZIndex = 12
	dismiss.Parent = card
	dismiss.Activated:Connect(function()
		skipRequested = true
	end)
end

return Reveal
