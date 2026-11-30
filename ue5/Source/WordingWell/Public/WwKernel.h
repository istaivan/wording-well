#pragma once

#include "CoreMinimal.h"

// The Wording Well scoring kernel, native. Same arithmetic as live/score.js and the
// wasm build of c/ww_kernel.c; the stamp stays 50.
struct WORDINGWELL_API FWwKernel
{
	static int32 Version();
	static int32 LetterValue(TCHAR Letter);
	static int32 Score(int32 LetterSum, int32 Length, int32 Level, int32 WordsInClear, int32 FullLines);
	static int32 Scale(int32 InScore, int32 Factor);
	static int32 HighBonus(int32 HighCells, int32 Level);
	static int32 Peel(int32 Layers, int32 WordLen);
	// A word's clear score from its letters, as the page scores a lone word.
	static int32 WordScore(const FString& Word, int32 Level);
};
