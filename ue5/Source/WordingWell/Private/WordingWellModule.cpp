#include "Modules/ModuleManager.h"
#include "WwKernel.h"

// On load the module scores two words through the kernel and checks them against the
// numbers the JS twin gives (live/score.js): STONE at level 1 is 25, QUARTZ at level 2 is 288.
class FWordingWellModule : public FDefaultGameModuleImpl
{
public:
	virtual void StartupModule() override
	{
		const bool bAgrees = FWwKernel::Version() == 50
			&& FWwKernel::WordScore(TEXT("STONE"), 1) == 25
			&& FWwKernel::WordScore(TEXT("QUARTZ"), 2) == 288;
		UE_LOG(LogTemp, Log, TEXT("Wording Well kernel %d: %s"), FWwKernel::Version(), bAgrees ? TEXT("agrees with the page") : TEXT("DISAGREES with the page"));
	}
};

IMPLEMENT_PRIMARY_GAME_MODULE(FWordingWellModule, WordingWell, "WordingWell");
