--!strict
-- 画面に出す文言。コードと分けて、あとで英語を足せるようにする。

local Strings = {
	Cut = "切る",
	NormalBamboo = "竹",
	GlowingBamboo = "光る竹（%s）",

	HudBamboo = "竹材 %d",
	HudDex = "図鑑 %d/%d",
	Hint = "光る竹をさがして、長押しで切ろう！",
	SaveOff = "※ テスト中のため保存されません",

	OpenPanel = "なかま",
	PanelTitle = "なかま・図鑑",
	Close = "×",
	Unknown = "？？？",
	RowStats = "Lv %d　つよさ %d　かけら %d",
	RowMax = "Lv %d（最大）　つよさ %d　かけら %d",
	Equip = "つれていく",
	Unequip = "はずす",
	Feed1 = "ごはん\n×1",
	Feed10 = "ごはん\n×10",
	Odds = "光る竹の出やすさ：%s",
	OddsEntry = "%s %d%%",

	RevealNew = "あたらしいなかま！",
	RevealDuplicate = "絆のかけら +1",

	KickLoadFailed = "データの読み込みに失敗しました。もう一度参加してください。",
}

return Strings
