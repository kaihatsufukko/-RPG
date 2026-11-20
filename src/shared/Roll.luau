--!strict
-- 抽選の計算。乱数は引数でもらうので、同じ入力なら同じ結果になる。

local Roll = {}

-- weights の重みに比例して添字を1つ選ぶ。r は 0 以上 1 未満の乱数。
function Roll.weightedIndex(weights: { number }, r: number): number
	local total = 0
	for _, w in weights do
		total += w
	end
	assert(total > 0, "weights must sum to a positive number")

	local target = r * total
	local acc = 0
	for i, w in weights do
		acc += w
		if target < acc then
			return i
		end
	end
	return #weights
end

-- 重みを百分率（合計100）に直す。
function Roll.percentages(weights: { number }): { number }
	local total = 0
	for _, w in weights do
		total += w
	end
	local result = {}
	for i, w in weights do
		result[i] = if total > 0 then w / total * 100 else 0
	end
	return result
end

return Roll
