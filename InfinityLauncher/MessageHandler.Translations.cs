#nullable enable
using System;
using Newtonsoft.Json.Linq;

namespace InfinityLauncher;

public partial class MessageHandler
{
    private void OnGetTranslations(string lang)
    {
        if (lang != "es-419" && lang != "zh-CN" && lang != "zh-HK") lang = "en-US";
        try
        {
            var assembly = typeof(MessageHandler).Assembly;
            JObject strings = JObject.Parse(ResourceBuilder.ReadEmbeddedResource(assembly, $"wwwroot.translations.{lang}.json"));
            if (lang != "en-US")
            {
                JObject english = JObject.Parse(ResourceBuilder.ReadEmbeddedResource(assembly, "wwwroot.translations.en-US.json"));
                foreach (var property in english.Properties())
                    if (strings[property.Name] == null) strings[property.Name] = property.Value;
            }
            Send(new JObject { ["type"] = "translations", ["lang"] = lang, ["strings"] = strings });
        }
        catch
        {
            Send(new JObject { ["type"] = "translations", ["lang"] = "en-US", ["strings"] = new JObject() });
        }
    }

    private void OnGetTranslationsList()
    {
        Send(new JObject
        {
            ["type"] = "translationsList",
            ["langs"] = new JArray
            {
                new JObject { ["lang"] = "en-US", ["name"] = "English (US)" },
                new JObject { ["lang"] = "es-419", ["name"] = "Espa\u00f1ol (Latinoam\u00e9rica)" },
                new JObject { ["lang"] = "zh-CN", ["name"] = "\u4e2d\u6587(\u7b80\u4f53)" },
                new JObject { ["lang"] = "zh-HK", ["name"] = "\u4e2d\u6587(\u7e41\u9ad4)" }
            }
        });
    }
}