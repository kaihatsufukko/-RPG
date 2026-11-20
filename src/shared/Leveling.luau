--!strict
-- レベルと経験値の計算。

local Leveling = {}

-- level から次のレベルに上がるのに必要な経験値
function Leveling.expToNext(level: number): number
	return 30 + 15 * (level - 1)
end

-- 経験値を足す。戻り値は 新しいレベル、新しい経験値、上がったレベル数。
function Leveling.addExp(level: number, exp: number, amount: number, maxLevel: number): (number, number, number)
	if level >= maxLevel then
		return maxLevel, 0, 0
	end

	local gained = 0
	exp += amount
	while level < maxLevel do
		local need = Leveling.expToNext(level)
		if exp < need then
			break
		end
		exp -= need
		level += 1
		gained += 1
	end
	if level >= maxLevel then
		exp = 0
	end
	return level, exp, gained
end

-- 上限レベルまでに、あとどれだけ経験値が必要か
function Leveling.expToMax(level: number, exp: number, maxLevel: number): number
	local total = 0
	for l = level, maxLevel - 1 do
		total += Leveling.expToNext(l)
	end
	return math.max(0, total - exp)
end

function Leveling.power(basePower: number, powerPerLevel: number, level: number): number
	return basePower + powerPerLevel * (level - 1)
end

return Leveling
