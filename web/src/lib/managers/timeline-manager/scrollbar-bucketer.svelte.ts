import { fromTimelinePlainDate } from '$lib/utils/timeline-util';
import { DateTime } from 'luxon';
import type { MonthGroup } from './month-group.svelte';
import type { TimelineManager } from './timeline-manager.svelte';
import type { ScrubberMonth } from './types';
import type { ScrollbarIntervalMode } from './scrollbar-interval.store';

const fmtDay = (d: DateTime) => d.toFormat('dd.LLL');
const fmtMonth = (d: DateTime) => d.toFormat('LLL yyyy');
const fmtHour = (d: DateTime) => d.toFormat('HH:00');

export class ScrollbarBucketer {
  build(manager: TimelineManager, mode: ScrollbarIntervalMode): ScrubberMonth[] {
    if (mode === 'MONTH') {
      return this.#byMonth(manager.months);
    }
    if (mode === 'DAY') {
      return this.#byDay(manager.months);
    }
    if (mode === 'HOUR') {
      return this.#byHour(manager.months);
    }
    // AUTO: determine based on actual date range
    const autoMode = this.#determineAutoMode(manager.months);
    return this.build(manager, autoMode);
  }

  #determineAutoMode(months: MonthGroup[]): ScrollbarIntervalMode {
    if (months.length === 0) return 'MONTH';
    
    // Get earliest and latest dates
    const firstMonth = months[months.length - 1]; // Months are reverse sorted
    const lastMonth = months[0];
    
    if (!firstMonth || !lastMonth) return 'MONTH';
    
    const startDate = fromTimelinePlainDate({ 
      year: firstMonth.yearMonth.year, 
      month: firstMonth.yearMonth.month, 
      day: 1 
    });
    const endDate = fromTimelinePlainDate({ 
      year: lastMonth.yearMonth.year, 
      month: lastMonth.yearMonth.month, 
      day: 28 // Use 28 as a safe end-of-month estimate
    });
    
    const daysDiff = endDate.diff(startDate, 'days').days;
    
    // Decision logic based on original requirements:
    // <= 1 day: HOUR
    // < 3 months (90 days): DAY
    // >= 3 months: MONTH
    if (daysDiff <= 1) return 'HOUR';
    if (daysDiff < 90) return 'DAY';
    return 'MONTH';
  }

  #byMonth(months: MonthGroup[]): ScrubberMonth[] {
    return months.map((m) => ({
      assetCount: m.assetsCount,
      year: m.yearMonth.year,
      month: m.yearMonth.month,
      title: fmtMonth(fromTimelinePlainDate({ year: m.yearMonth.year, month: m.yearMonth.month, day: 1 })),
      height: m.height,
    }));
  }

  #byDay(months: MonthGroup[]): ScrubberMonth[] {
    const out: ScrubberMonth[] = [];
    for (const m of months) {
      // Fallback to a single segment when not yet loaded
      if (!m.isLoaded || m.assetsCount === 0) {
        out.push({
          assetCount: m.assetsCount,
          year: m.yearMonth.year,
          month: m.yearMonth.month,
          title: fmtMonth(fromTimelinePlainDate({ year: m.yearMonth.year, month: m.yearMonth.month, day: 1 })),
          height: m.height,
        });
        continue;
      }
      const total = Math.max(1, m.assetsCount);
      for (const g of m.dayGroups) {
        const count = g.viewerAssets.length;
        if (count === 0) continue;
        const date = fromTimelinePlainDate({ year: m.yearMonth.year, month: m.yearMonth.month, day: g.day });
        out.push({
          assetCount: count,
          year: m.yearMonth.year,
          month: m.yearMonth.month,
          title: fmtDay(date),
          height: m.height * (count / total),
        });
      }
    }
    return out;
  }

  #byHour(months: MonthGroup[]): ScrubberMonth[] {
    const out: ScrubberMonth[] = [];
    for (const m of months) {
      if (!m.isLoaded || m.assetsCount === 0) {
        out.push({
          assetCount: m.assetsCount,
          year: m.yearMonth.year,
          month: m.yearMonth.month,
          title: fmtMonth(fromTimelinePlainDate({ year: m.yearMonth.year, month: m.yearMonth.month, day: 1 })),
          height: m.height,
        });
        continue;
      }

      const perHour = new Array<number>(24).fill(0);
      for (const g of m.dayGroups) {
        for (const va of g.viewerAssets) {
          const h = va.asset.localDateTime.hour ?? 0;
          perHour[h]++;
        }
      }
      const total = Math.max(1, m.assetsCount);
      for (let h = 0; h < 24; h++) {
        const count = perHour[h];
        if (count === 0) continue;
        const label = fmtHour(DateTime.fromObject({ year: m.yearMonth.year, month: m.yearMonth.month, day: 1, hour: h }));
        out.push({
          assetCount: count,
          year: m.yearMonth.year,
          month: m.yearMonth.month,
          title: label,
          height: m.height * (count / total),
        });
      }
    }
    return out;
  }
}
