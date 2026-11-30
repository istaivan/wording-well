using UnrealBuildTool;
using System.Collections.Generic;

public class WordingWellEditorTarget : TargetRules
{
	public WordingWellEditorTarget(TargetInfo Target) : base(Target)
	{
		Type = TargetType.Editor;
		DefaultBuildSettings = BuildSettingsVersion.V7;
		IncludeOrderVersion = EngineIncludeOrderVersion.Unreal5_8;
		ExtraModuleNames.Add("WordingWell");
	}
}
