#include "WwKernel.h"

// The page's kernel, compiled here unchanged (its extern "C" guard covers C++).
#include "../../../../c/ww_kernel.c"

int32 FWwKernel::Version() { return ww_kernel_version(); }
int32 FWwKernel::LetterValue(TCHAR Letter) { return ww_letter_value(static_cast<int>(Letter)); }
int32 FWwKernel::Score(int32 LetterSum, int32 Length, int32 Level, int32 WordsInClear, int32 FullLines) { return ww_score(LetterSum, Length, Level, WordsInClear, FullLines); }
int32 FWwKernel::Scale(int32 InScore, int32 Factor) { return ww_scale(InScore, Factor); }
int32 FWwKernel::HighBonus(int32 HighCells, int32 Level) { return ww_high_bonus(HighCells, Level); }
int32 FWwKernel::Peel(int32 Layers, int32 WordLen) { return ww_peel(Layers, WordLen); }

int32 FWwKernel::WordScore(const FString& Word, int32 Level)
{
	int32 Sum = 0;
	for (TCHAR Ch : Word) { Sum += LetterValue(Ch); }
	return Score(Sum, Word.Len(), Level, 1, 0);
}
