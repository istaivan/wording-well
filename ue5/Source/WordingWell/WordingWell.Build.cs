using UnrealBuildTool;

// Core only: the module is the scoring kernel, not a second game. The kernel source is
// the page's own c/ww_kernel.c, included in place so UBT and clang compile one file.
public class WordingWell : ModuleRules
{
	public WordingWell(ReadOnlyTargetRules Target) : base(Target)
	{
		PCHUsage = PCHUsageMode.UseExplicitOrSharedPCHs;
		CppStandard = CppStandardVersion.Cpp20;
		PublicDependencyModuleNames.AddRange(new string[] { "Core" });
	}
}
