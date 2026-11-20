--!strict
-- 画面上部の表示（竹材、図鑑の進み具合、最初の案内）と、なかま画面を開くボタン。

local ReplicatedStorage = game:GetService("ReplicatedStorage")

local Shared = ReplicatedStorage:WaitForChild("Shared")
local Characters = require(Shared.Characters)
local Strings = require(Shared.Strings)

local ClientState = require(script.Parent.ClientState)
local Ui = require(script.Parent.Ui)

local Hud = {}

function Hud.start(gui: ScreenGui, onOpenPanel: () -> ())
	local bar = Ui.frame(gui, Ui.PANEL_COLOR, 12)
	bar.Name = "Hud"
	bar.AnchorPoint = Vector2.new(0.5, 0)
	bar.Position = UDim2.new(0.5, 0, 0, 6)
	bar.Size = UDim2.fromOffset(250, 40)
	bar.BackgroundTransparency = 0.15

	local bambooLabel = Ui.label(bar, "", 18)
	bambooLabel.Position = UDim2.fromOffset(14, 0)
	bambooLabel.Size = UDim2.new(0.5, -14, 1, 0)

	local dexLabel = Ui.label(bar, "", 18)
	dexLabel.Position = UDim2.new(0.5, 0, 0, 0)
	dexLabel.Size = UDim2.new(0.5, -14, 1, 0)
	dexLabel.TextXAlignment = Enum.TextXAlignment.Right

	local hint = Ui.label(gui, Strings.Hint, 20)
	hint.Name = "Hint"
	hint.AnchorPoint = Vector2.new(0.5, 0)
	hint.Position = UDim2.new(0.5, 0, 0, 52)
	hint.Size = UDim2.fromOffset(420, 30)
	hint.TextXAlignment = Enum.TextXAlignment.Center
	hint.TextStrokeTransparency = 0.4
	hint.TextTruncate = Enum.TextTruncate.None

	local saveOff = Ui.label(gui, Strings.SaveOff, 14)
	saveOff.Name = "SaveOff"
	saveOff.AnchorPoint = Vector2.new(0.5, 1)
	saveOff.Position = UDim2.new(0.5, 0, 1, -6)
	saveOff.Size = UDim2.fromOffset(320, 20)
	saveOff.TextXAlignment = Enum.TextXAlignment.Center
	saveOff.TextColor3 = Ui.SUBTLE_TEXT_COLOR
	saveOff.TextStrokeTransparency = 0.5
	saveOff.Visible = false

	-- 右端の中ほど。スマホのジャンプボタン（右下）と重ならない位置。
	local openButton = Ui.button(gui, Strings.OpenPanel, 20, Ui.BUTTON_COLOR)
	openButton.Name = "OpenPanel"
	openButton.AnchorPoint = Vector2.new(1, 0.5)
	openButton.Position = UDim2.new(1, -10, 0.38, 0)
	openButton.Size = UDim2.fromOffset(92, 56)
	openButton.Activated:Connect(onOpenPanel)

	ClientState.observe(function(state)
		local owned = 0
		for _, def in Characters.list do
			if state.characters[def.id] then
				owned += 1
			end
		end
		bambooLabel.Text = string.format(Strings.HudBamboo, state.bamboo)
		dexLabel.Text = string.format(Strings.HudDex, owned, #Characters.list)
		hint.Visible = owned == 0
		saveOff.Visible = not state.saveEnabled
	end)
end

return Hud
