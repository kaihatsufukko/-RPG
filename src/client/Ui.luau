--!strict
-- 画面部品を作る小さな道具。

local Ui = {}

Ui.FONT = Enum.Font.GothamBold
Ui.PANEL_COLOR = Color3.fromRGB(34, 44, 38)
Ui.ROW_COLOR = Color3.fromRGB(48, 62, 52)
Ui.BUTTON_COLOR = Color3.fromRGB(96, 150, 70)
Ui.BUTTON_ALT_COLOR = Color3.fromRGB(190, 140, 60)
Ui.DISABLED_COLOR = Color3.fromRGB(80, 86, 82)
Ui.TEXT_COLOR = Color3.fromRGB(255, 255, 255)
Ui.SUBTLE_TEXT_COLOR = Color3.fromRGB(200, 212, 200)

function Ui.corner(parent: GuiObject, radius: number)
	local corner = Instance.new("UICorner")
	corner.CornerRadius = UDim.new(0, radius)
	corner.Parent = parent
end

function Ui.frame(parent: Instance, color: Color3, radius: number): Frame
	local frame = Instance.new("Frame")
	frame.BackgroundColor3 = color
	frame.BorderSizePixel = 0
	frame.Parent = parent
	if radius > 0 then
		Ui.corner(frame, radius)
	end
	return frame
end

function Ui.label(parent: Instance, text: string, textSize: number): TextLabel
	local label = Instance.new("TextLabel")
	label.BackgroundTransparency = 1
	label.Font = Ui.FONT
	label.Text = text
	label.TextSize = textSize
	label.TextColor3 = Ui.TEXT_COLOR
	label.TextXAlignment = Enum.TextXAlignment.Left
	label.TextTruncate = Enum.TextTruncate.AtEnd
	label.Parent = parent
	return label
end

function Ui.button(parent: Instance, text: string, textSize: number, color: Color3): TextButton
	local button = Instance.new("TextButton")
	button.AutoButtonColor = true
	button.BackgroundColor3 = color
	button.BorderSizePixel = 0
	button.Font = Ui.FONT
	button.Text = text
	button.TextSize = textSize
	button.TextColor3 = Ui.TEXT_COLOR
	button.Parent = parent
	Ui.corner(button, 10)
	return button
end

function Ui.color(c: { number }): Color3
	return Color3.fromRGB(c[1], c[2], c[3])
end

return Ui
