import { EVENT_TEMPLATES } from '../data/eventTemplates';
import { KPI_META } from '../data/scenario';
import {
  KPIKey,
  KPIValues,
  NewsBulletin,
  ScenarioEventRule,
  SimulationEvent,
  SimulationStage,
  Stakeholder,
  StakeholderId,
} from '../types/simulation';
import { clampScore, deriveStanceFromTrust, KPI_KEYS } from './consequenceEngine';

export interface EventEvaluationResult {
  newEvents: SimulationEvent[];
  kpisAfterEvents: KPIValues;
  explanations: Partial<Record<KPIKey, string>>;
  newsItems: NewsBulletin[];
}

/**
 * Evaluates deterministic event templates against current KPIs and timeline state.
 * Never invents unrelated random crises; every event cites the exact threshold reason.
 */
export function evaluateTriggeredEvents(params: {
  kpis: KPIValues;
  stage: SimulationStage;
  hoursElapsed: number;
  existingEvents: SimulationEvent[];
  lastOptionId?: string;
  customEventRules?: ScenarioEventRule[];
}): EventEvaluationResult {
  const { kpis, stage, hoursElapsed, existingEvents, lastOptionId, customEventRules } = params;
  const alreadyTriggeredTemplates = new Set(
    existingEvents.map((ev) => ev.templateId)
  );

  const newEvents: SimulationEvent[] = [];
  const nextKpis: KPIValues = { ...kpis };
  const explanations: Partial<Record<KPIKey, string>> = {};
  const newsItems: NewsBulletin[] = [];

  const rulesToEvaluate: Array<{
    templateId: string;
    title: string;
    category: SimulationEvent['category'];
    severity: SimulationEvent['severity'];
    description: string;
    affectedKpis: Partial<KPIValues>;
    actionOptions: SimulationEvent['actionOptions'];
    checkTrigger: () => { triggered: boolean; reason: string };
  }> =
    customEventRules && customEventRules.length > 0
      ? customEventRules.map((rule) => ({
          templateId: rule.templateId,
          title: rule.title,
          category: rule.category,
          severity: rule.severity,
          description: rule.description,
          affectedKpis: rule.affectedKpis,
          actionOptions: rule.actionOptions,
          checkTrigger: () => {
            if (rule.triggerRule.type === 'kpi_below' && rule.triggerRule.kpiKey) {
              const val = nextKpis[rule.triggerRule.kpiKey];
              if (val < rule.triggerRule.threshold) {
                return {
                  triggered: true,
                  reason: `${KPI_META[rule.triggerRule.kpiKey].label} fell to ${val}/100 (below ${rule.triggerRule.threshold} threshold).`,
                };
              }
            } else if (
              rule.triggerRule.type === 'stage_at_least' &&
              stage >= rule.triggerRule.threshold &&
              hoursElapsed >= 24
            ) {
              return {
                triggered: true,
                reason: `Stage ${stage} operational threshold triggered at Hour ${hoursElapsed}.`,
              };
            }
            return { triggered: false, reason: '' };
          },
        }))
      : EVENT_TEMPLATES.map((template) => ({
          templateId: template.templateId,
          title: template.title,
          category: template.category,
          severity: template.severity,
          description: template.description,
          affectedKpis: template.affectedKpis,
          actionOptions: template.actionOptions,
          checkTrigger: () =>
            template.checkTrigger({
              kpis: nextKpis,
              stage,
              hoursElapsed,
              lastOptionId,
            }),
        }));

  for (const template of rulesToEvaluate) {
    if (alreadyTriggeredTemplates.has(template.templateId)) {
      continue;
    }

    const check = template.checkTrigger();

    if (check.triggered) {
      const eventId = `ev-${template.templateId}-h${hoursElapsed}`;
      newEvents.push({
        id: eventId,
        templateId: template.templateId,
        hourTriggered: hoursElapsed,
        stage,
        title: template.title,
        category: template.category,
        severity: template.severity,
        description: template.description,
        triggerReason: check.reason,
        affectedKpis: template.affectedKpis,
        isResolved: false,
        actionOptions: template.actionOptions,
      });

      for (const key of KPI_KEYS) {
        const delta = template.affectedKpis[key];
        if (typeof delta === 'number' && delta !== 0) {
          const updated = clampScore(nextKpis[key] + delta);
          const actualDelta = updated - nextKpis[key];
          nextKpis[key] = updated;
          explanations[key] = `${template.title} impacted ${KPI_META[key].label} (${
            actualDelta >= 0 ? `+${actualDelta}` : actualDelta
          }).`;
        }
      }

      newsItems.push({
        id: `news-${eventId}`,
        hour: hoursElapsed,
        stage,
        headline: template.title,
        source:
          template.category === 'investor'
            ? 'Markets & Capital Desk'
            : template.category === 'workforce'
            ? 'Workforce & Labour Watch'
            : template.category === 'customer'
            ? 'Consumer & SLA Review'
            : 'Operations Telemetry Desk',
        tone:
          template.severity === 'critical'
            ? 'critical'
            : template.severity === 'elevated'
            ? 'warning'
            : 'neutral',
        summary: check.reason,
      });
    }
  }

  return {
    newEvents,
    kpisAfterEvents: nextKpis,
    explanations,
    newsItems,
  };
}

export function applyEventResolution(params: {
  event: SimulationEvent;
  actionId: string;
  currentKpis: KPIValues;
  stakeholders: Record<StakeholderId, Stakeholder>;
}): {
  resolvedEvent: SimulationEvent;
  nextKpis: KPIValues;
  nextStakeholders: Record<StakeholderId, Stakeholder>;
  hoursCost: number;
  outcomeNote: string;
} {
  const { event, actionId, currentKpis, stakeholders } = params;
  const action =
    event.actionOptions.find((a) => a.id === actionId) ?? event.actionOptions[0];

  const nextKpis: KPIValues = { ...currentKpis };
  for (const key of KPI_KEYS) {
    const delta = action.kpiAdjustments[key];
    if (typeof delta === 'number') {
      nextKpis[key] = clampScore(nextKpis[key] + delta);
    }
  }

  const nextStakeholders: Record<StakeholderId, Stakeholder> = { ...stakeholders };
  (Object.keys(stakeholders) as StakeholderId[]).forEach((id) => {
    const delta = action.trustAdjustments[id];
    if (typeof delta === 'number') {
      const prev = stakeholders[id];
      const nextTrust = clampScore(prev.trustLevel + delta);
      nextStakeholders[id] = {
        ...prev,
        previousTrustLevel: prev.trustLevel,
        trustLevel: nextTrust,
        stance: deriveStanceFromTrust(nextTrust),
      };
    }
  });

  const resolvedEvent: SimulationEvent = {
    ...event,
    isResolved: true,
    resolutionNote: action.outcomeNote,
  };

  return {
    resolvedEvent,
    nextKpis,
    nextStakeholders,
    hoursCost: action.hoursCost,
    outcomeNote: action.outcomeNote,
  };
}
