"use client";

import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { getModelsForProvider } from "@/constants/modelCatalog";
import { PROVIDERS } from "@/constants/providers";
import type { ProviderId } from "@/types/workload";

interface ProviderSelectProps {
  idPrefix: string;
  providerId: ProviderId;
  modelId: string;
  providerError?: string;
  modelError?: string;
  onProviderChange: (providerId: ProviderId) => void;
  onModelChange: (modelId: string) => void;
}

export function ProviderSelect({
  idPrefix,
  providerId,
  modelId,
  providerError,
  modelError,
  onProviderChange,
  onModelChange,
}: ProviderSelectProps) {
  const commercialProviders = PROVIDERS.filter(
    (p) => p.category === "commercial-api"
  );
  const hostedOpenWeightProviders = PROVIDERS.filter(
    (p) => p.category === "hosted-open-weight"
  );
  const availableModels = getModelsForProvider(providerId);

  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
      {/* AI Provider */}
      <div className="space-y-1.5">
        <Label htmlFor={`${idPrefix}-provider`}>AI Provider</Label>
        <Select
          value={providerId}
          onValueChange={(value) => onProviderChange(value as ProviderId)}
        >
          <SelectTrigger
            id={`${idPrefix}-provider`}
            aria-invalid={Boolean(providerError)}
            aria-describedby={providerError ? `${idPrefix}-provider-err` : undefined}
          >
            <SelectValue placeholder="Select provider" />
          </SelectTrigger>
          <SelectContent>
            <SelectGroup>
              <div className="px-2.5 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Commercial APIs
              </div>
              {commercialProviders.map((provider) => (
                <SelectItem key={provider.id} value={provider.id}>
                  <span className="flex items-center gap-2">
                    <span
                      className="h-2 w-2 shrink-0 rounded-full"
                      style={{ backgroundColor: provider.accentColor }}
                      aria-hidden="true"
                    />
                    <span>{provider.name}</span>
                  </span>
                </SelectItem>
              ))}
            </SelectGroup>
            <SelectGroup>
              <div className="mt-1 border-t border-slate-100 px-2.5 pb-1 pt-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Hosted Open-Weight
              </div>
              {hostedOpenWeightProviders.map((provider) => (
                <SelectItem key={provider.id} value={provider.id}>
                  <span className="flex items-center gap-2">
                    <span
                      className="h-2 w-2 shrink-0 rounded-full"
                      style={{ backgroundColor: provider.accentColor }}
                      aria-hidden="true"
                    />
                    <span>{provider.name}</span>
                  </span>
                </SelectItem>
              ))}
            </SelectGroup>
          </SelectContent>
        </Select>
        {providerError && (
          <p id={`${idPrefix}-provider-err`} className="text-xs text-rose-600">
            {providerError}
          </p>
        )}
      </div>

      {/* AI Model */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between gap-2">
          <Label htmlFor={`${idPrefix}-model`}>AI Model</Label>
          <Badge variant="amber" className="px-2 py-0 text-[10px]">
            Placeholder catalog
          </Badge>
        </div>
        <Select value={modelId} onValueChange={onModelChange}>
          <SelectTrigger
            id={`${idPrefix}-model`}
            aria-invalid={Boolean(modelError)}
            aria-describedby={modelError ? `${idPrefix}-model-err` : `${idPrefix}-model-hint`}
          >
            <SelectValue placeholder="Select model tier" />
          </SelectTrigger>
          <SelectContent>
            {availableModels.map((model) => (
              <SelectItem key={model.id} value={model.id}>
                {model.displayName}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        {modelError ? (
          <p id={`${idPrefix}-model-err`} className="text-xs text-rose-600">
            {modelError}
          </p>
        ) : (
          <p id={`${idPrefix}-model-hint`} className="text-[11px] text-slate-500">
            Verified model IDs and rate cards will replace placeholders in upcoming updates.
          </p>
        )}
      </div>
    </div>
  );
}
