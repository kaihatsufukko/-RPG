--!strict
-- なかま・図鑑の画面。全キャラを並べ、持っていないキャラは「？？？」で出す。
-- ここから、連れていくキャラの切り替えと、ごはん（竹材で経験値）ができる。

local GuiService = game:GetService("GuiService")
local ReplicatedStorage = game:GetService("ReplicatedStorage")

local Shared = ReplicatedStorage:WaitForChild("Shared")
local Areas = require(Shared.Areas)
local Characters = require(Shared.Characters)
local Config = require(Shared.Config)
local Leveling = require(Shared.Leveling)
local Rarities = require(Shared.Rarities)
local Roll = require(Shared.Roll)
local Strings = require(Shared.Strings)
local Types = require(Shared.Types)

local ClientState = require(script.Parent.ClientState)
local Ui = require(script.Parent.Ui)

type CharacterDef = Characters.CharacterDef
type Snapshot = Types.Snapshot

type Row = {
	def: CharacterDef,
	swatch: Frame,
	question: TextLabel,
	name: TextLabel,
	stats: TextLabel,
	expFill: Frame,
	expBack: Frame,
	equip: TextButton,
	feed1: TextButton,
	feed10: TextButton,
}

local ROW_HEIGHT = 84
local UNKNOWN_COLOR = Color3.fromRGB(70, 78, 74)

local CharacterPanel = {}

local function rarityColor(rarityId: number): Color3
	local rarity = Rarities.get(rarityId)
	return if rarity then Ui.color(rarity.color) else Ui.TEXT_COLOR
end

local function rarityStars(rarityId: number): string
	local rarity = Rarities.get(rarityId)
	return if rarity then rarity.stars else ""
end

local function oddsText(): string
	local area = Areas.get(1)
	if not area then
		return ""
	end
	local weights = {}
	for index, entry in area.glowWeights do
		weights[index] = entry.weight
	end
	local parts = {}
	for index, percent in Roll.percentages(weights) do
		local rarity = Rarities.get(area.glowWeights[index].rarity)
		if rarity then
			table.insert(parts, string.format(Strings.OddsEntry, rarity.name, math.floor(percent + 0.5)))
		end
	end
	return string.format(Strings.Odds, table.concat(parts, " / "))
end

local function createRow(parent: Instance, def: CharacterDef, order: number, equipRemote: RemoteEvent, feedRemote: RemoteEvent): Row
	local frame = Ui.frame(parent, Ui.ROW_COLOR, 12)
	frame.Name = def.id
	frame.LayoutOrder = order
	frame.Size = UDim2.new(1, -10, 0, ROW_HEIGHT)

	local swatch = Ui.frame(frame, UNKNOWN_COLOR, 26)
	swatch.Position = UDim2.fromOffset(10, 16)
	swatch.Size = UDim2.fromOffset(52, 52)

	local question = Ui.label(swatch, "？", 26)
	question.Size = UDim2.fromScale(1, 1)
	question.TextXAlignment = Enum.TextXAlignment.Center

	local textWidth = UDim2.new(1, -72 - 232, 0, 0)

	local name = Ui.label(frame, Strings.Unknown, 18)
	name.Position = UDim2.fromOffset(72, 6)
	name.Size = textWidth + UDim2.fromOffset(0, 22)

	local stars = Ui.label(frame, rarityStars(def.rarity), 14)
	stars.Position = UDim2.fromOffset(72, 28)
	stars.Size = textWidth + UDim2.fromOffset(0, 16)
	stars.TextColor3 = rarityColor(def.rarity)

	local stats = Ui.label(frame, "", 14)
	stats.Position = UDim2.fromOffset(72, 45)
	stats.Size = textWidth + UDim2.fromOffset(0, 18)
	stats.TextColor3 = Ui.SUBTLE_TEXT_COLOR

	local expBack = Ui.frame(frame, Color3.fromRGB(28, 36, 31), 4)
	expBack.Position = UDim2.fromOffset(72, 68)
	expBack.Size = textWidth + UDim2.fromOffset(0, 8)

	local expFill = Ui.frame(expBack, Color3.fromRGB(150, 220, 110), 4)
	expFill.Size = UDim2.fromScale(0, 1)

	local feed10 = Ui.button(frame, Strings.Feed10, 14, Ui.BUTTON_ALT_COLOR)
	feed10.AnchorPoint = Vector2.new(1, 0.5)
	feed10.Position = UDim2.new(1, -8, 0.5, 0)
	feed10.Size = UDim2.fromOffset(62, 56)

	local feed1 = Ui.button(frame, Strings.Feed1, 14, Ui.BUTTON_ALT_COLOR)
	feed1.AnchorPoint = Vector2.new(1, 0.5)
	feed1.Position = UDim2.new(1, -76, 0.5, 0)
	feed1.Size = UDim2.fromOffset(62, 56)

	local equip = Ui.button(frame, Strings.Equip, 14, Ui.BUTTON_COLOR)
	equip.AnchorPoint = Vector2.new(1, 0.5)
	equip.Position = UDim2.new(1, -144, 0.5, 0)
	equip.Size = UDim2.fromOffset(84, 56)

	equip.Activated:Connect(function()
		local state = ClientState.get()
		if not state.characters[def.id] then
			return
		end
		equipRemote:FireServer(if state.equipped == def.id then "" else def.id)
	end)
	feed1.Activated:Connect(function()
		feedRemote:FireServer(def.id, 1)
	end)
	feed10.Activated:Connect(function()
		feedRemote:FireServer(def.id, 10)
	end)

	return {
		def = def,
		swatch = swatch,
		question = question,
		name = name,
		stats = stats,
		expFill = expFill,
		expBack = expBack,
		equip = equip,
		feed1 = feed1,
		feed10 = feed10,
	}
end

local function updateRow(row: Row, state: Snapshot)
	local def = row.def
	local owned = state.characters[def.id]

	row.equip.Visible = owned ~= nil
	row.feed1.Visible = owned ~= nil
	row.feed10.Visible = owned ~= nil
	row.expBack.Visible = owned ~= nil
	row.question.Visible = owned == nil

	if not owned then
		row.swatch.BackgroundColor3 = UNKNOWN_COLOR
		row.name.Text = Strings.Unknown
		row.stats.Text = ""
		return
	end

	local isMax = owned.level >= Config.MaxLevel
	local power = Leveling.power(def.basePower, def.powerPerLevel, owned.level)
	local isEquipped = state.equipped == def.id
	local canFeed = not isMax and state.bamboo > 0

	row.swatch.BackgroundColor3 = Ui.color(def.bodyColor)
	row.name.Text = def.name
	row.stats.Text = string.format(if isMax then Strings.RowMax else Strings.RowStats, owned.level, power, owned.shards)
	row.expFill.Size = UDim2.fromScale(if isMax then 1 else math.clamp(owned.exp / Leveling.expToNext(owned.level), 0, 1), 1)
	row.equip.Text = if isEquipped then Strings.Unequip else Strings.Equip
	row.equip.BackgroundColor3 = if isEquipped then Ui.DISABLED_COLOR else Ui.BUTTON_COLOR
	row.feed1.BackgroundColor3 = if canFeed then Ui.BUTTON_ALT_COLOR else Ui.DISABLED_COLOR
	row.feed10.BackgroundColor3 = if canFeed then Ui.BUTTON_ALT_COLOR else Ui.DISABLED_COLOR
end

-- 画面を作り、開閉を切り替える関数を返す
function CharacterPanel.start(gui: ScreenGui, equipRemote: RemoteEvent, feedRemote: RemoteEvent): () -> ()
	local panel = Ui.frame(gui, Ui.PANEL_COLOR, 16)
	panel.Name = "CharacterPanel"
	panel.AnchorPoint = Vector2.new(0.5, 0.5)
	panel.Position = UDim2.fromScale(0.5, 0.5)
	panel.Size = UDim2.fromScale(0.92, 0.88)
	panel.ZIndex = 5
	panel.Visible = false

	local constraint = Instance.new("UISizeConstraint")
	constraint.MaxSize = Vector2.new(600, 520)
	constraint.Parent = panel

	local title = Ui.label(panel, Strings.PanelTitle, 22)
	title.Position = UDim2.fromOffset(18, 4)
	title.Size = UDim2.new(1, -90, 0, 44)

	-- 開いている間はスマホの移動スティックとジャンプボタンを隠す。
	-- 小さい画面ではジャンプボタンが「ごはん」ボタンに重なり、押し間違えるため。
	local function setOpen(open: boolean)
		panel.Visible = open
		GuiService.TouchControlsEnabled = not open
	end

	local close = Ui.button(panel, Strings.Close, 24, Ui.DISABLED_COLOR)
	close.AnchorPoint = Vector2.new(1, 0)
	close.Position = UDim2.new(1, -8, 0, 6)
	close.Size = UDim2.fromOffset(48, 40)
	close.Activated:Connect(function()
		setOpen(false)
	end)

	local list = Instance.new("ScrollingFrame")
	list.Name = "List"
	list.Position = UDim2.fromOffset(10, 52)
	list.Size = UDim2.new(1, -20, 1, -52 - 34)
	list.BackgroundTransparency = 1
	list.BorderSizePixel = 0
	list.ScrollBarThickness = 6
	list.ScrollingDirection = Enum.ScrollingDirection.Y
	list.AutomaticCanvasSize = Enum.AutomaticSize.Y
	list.CanvasSize = UDim2.new(0, 0, 0, 0)
	list.Parent = panel

	local layout = Instance.new("UIListLayout")
	layout.Padding = UDim.new(0, 6)
	layout.SortOrder = Enum.SortOrder.LayoutOrder
	layout.Parent = list

	local odds = Ui.label(panel, oddsText(), 14)
	odds.AnchorPoint = Vector2.new(0, 1)
	odds.Position = UDim2.new(0, 16, 1, -6)
	odds.Size = UDim2.new(1, -32, 0, 22)
	odds.TextColor3 = Ui.SUBTLE_TEXT_COLOR

	local rows: { Row } = {}
	for index, def in Characters.list do
		table.insert(rows, createRow(list, def, index, equipRemote, feedRemote))
	end

	ClientState.observe(function(state)
		for _, row in rows do
			updateRow(row, state)
		end
	end)

	return function()
		setOpen(not panel.Visible)
	end
end

return CharacterPanel
