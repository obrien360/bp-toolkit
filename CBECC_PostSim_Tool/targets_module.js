/**
 * targets_module.js - Energy Targets (WSEC/SEC C407 & LEED v4.1 / v4.0) Module
 * Runs 100% client-side in browser-only mode and local server mode.
 * Also exports pure calculation functions on window.TargetsModule and module.exports (for tests).
 */
(function (root) {
  'use strict';

  const CONVERSIONS = {
    KWH_TO_KBTU: 3.412,
    THERM_TO_KBTU: 100.0,
    LB_TO_KG: 0.45359237
  };

  const AREA_TYPES = [
    'Multifamily',
    'Health care/hospital',
    'Hotel/motel',
    'Office',
    'Restaurant',
    'Retail',
    'School',
    'Warehouse',
    'All others'
  ];

  const CLIMATE_ZONES = [
    '0A/1A', '0B/1B', '2A', '2B', '3A', '3B', '3C',
    '4A', '4B', '4C', '5A', '5B', '5C', '6A', '6B', '7', '8'
  ];

  // All standard data in one data object, keyed by standard and climate zone
  const ENERGY_TARGET_STANDARDS = {
    wsec_2021: {
      id: 'wsec_2021',
      label: '2021 WSEC C407',
      metricType: 'site_energy',
      metricNote: 'site energy, two checks',
      hasClimateZone: false,
      hasBpf: true,
      bpf: {
        'Multifamily': { reg: 0.51, total: 0.59 },
        'Health care/hospital': { reg: 0.70, total: 0.72 },
        'Hotel/motel': { reg: 0.51, total: 0.62 },
        'Office': { reg: 0.44, total: 0.58 },
        'Restaurant': { reg: 0.33, total: 0.59 },
        'Retail': { reg: 0.41, total: 0.46 },
        'School': { reg: 0.35, total: 0.52 },
        'Warehouse': { reg: 0.18, total: 0.29 },
        'All others': { reg: 0.43, total: 0.55 }
      }
    },
    sec_2021: {
      id: 'sec_2021',
      label: '2021 SEC C407',
      metricType: 'site_energy',
      metricNote: 'site energy, two checks',
      hasClimateZone: false,
      hasBpf: true,
      bpf: {
        'Multifamily': { reg: 0.45, total: 0.53 },
        'Health care/hospital': { reg: 0.70, total: 0.72 },
        'Hotel/motel': { reg: 0.46, total: 0.56 },
        'Office': { reg: 0.44, total: 0.58 },
        'Restaurant': { reg: 0.33, total: 0.59 },
        'Retail': { reg: 0.41, total: 0.46 },
        'School': { reg: 0.35, total: 0.52 },
        'Warehouse': { reg: 0.18, total: 0.29 },
        'All others': { reg: 0.43, total: 0.55 }
      }
    },
    wsec_2024: {
      id: 'wsec_2024',
      label: '2024 WSEC C407',
      metricType: 'site_energy',
      metricNote: 'site energy, two checks',
      hasClimateZone: false,
      hasBpf: true,
      bpf: {
        'Multifamily': { reg: 0.49, total: 0.50 },
        'Health care/hospital': { reg: 0.50, total: 0.58 },
        'Hotel/motel': { reg: 0.54, total: 0.51 },
        'Office': { reg: 0.43, total: 0.49 },
        'Restaurant': { reg: 0.49, total: 0.50 },
        'Retail': { reg: 0.41, total: 0.41 },
        'School': { reg: 0.43, total: 0.45 },
        'Warehouse': { reg: 0.23, total: 0.30 },
        'All others': { reg: 0.45, total: 0.46 }
      }
    },
    leed_v41: {
      id: 'leed_v41',
      label: 'LEED v4.1',
      metricType: 'energy_cost',
      metricNote: 'energy cost',
      hasClimateZone: true,
      hasBpf: true,
      climateZones: CLIMATE_ZONES,
      bpfArrays: {
        'Multifamily':          [0.68, 0.70, 0.66, 0.66, 0.69, 0.68, 0.59, 0.74, 0.76, 0.74, 0.70, 0.73, 0.75, 0.68, 0.71, 0.68, 0.72],
        'Health care/hospital': [0.60, 0.60, 0.58, 0.54, 0.56, 0.55, 0.55, 0.55, 0.54, 0.54, 0.57, 0.52, 0.54, 0.57, 0.52, 0.57, 0.57],
        'Hotel/motel':          [0.55, 0.53, 0.53, 0.52, 0.53, 0.54, 0.54, 0.53, 0.53, 0.52, 0.50, 0.51, 0.51, 0.50, 0.51, 0.50, 0.50],
        'Office':               [0.52, 0.57, 0.50, 0.56, 0.53, 0.56, 0.48, 0.51, 0.52, 0.49, 0.51, 0.51, 0.49, 0.52, 0.51, 0.49, 0.51],
        'Restaurant':           [0.63, 0.64, 0.60, 0.60, 0.60, 0.61, 0.58, 0.62, 0.57, 0.61, 0.63, 0.60, 0.64, 0.65, 0.62, 0.67, 0.70],
        'Retail':               [0.51, 0.54, 0.49, 0.55, 0.51, 0.55, 0.53, 0.51, 0.55, 0.54, 0.50, 0.54, 0.55, 0.50, 0.51, 0.48, 0.50],
        'School':               [0.39, 0.47, 0.38, 0.43, 0.38, 0.42, 0.40, 0.37, 0.40, 0.38, 0.36, 0.40, 0.36, 0.36, 0.37, 0.36, 0.37],
        'Warehouse':            [0.38, 0.42, 0.40, 0.42, 0.43, 0.44, 0.43, 0.44, 0.43, 0.46, 0.49, 0.47, 0.48, 0.54, 0.51, 0.57, 0.57],
        'All others':           [0.56, 0.57, 0.50, 0.52, 0.50, 0.54, 0.53, 0.53, 0.52, 0.54, 0.51, 0.51, 0.50, 0.50, 0.50, 0.50, 0.46]
      }
    },
    leed_v40: {
      id: 'leed_v40',
      label: 'LEED v4.0',
      metricType: 'energy_cost',
      metricNote: 'energy cost',
      hasClimateZone: false,
      hasBpf: false
    }
  };

  function getBpfForAreaType(standardId, areaType, climateZone = '4C') {
    const std = ENERGY_TARGET_STANDARDS[standardId];
    if (!std || !std.hasBpf) return null;
    if (std.hasClimateZone) {
      const zIdx = CLIMATE_ZONES.indexOf(climateZone);
      const arr = std.bpfArrays[areaType];
      if (!arr || zIdx < 0) return null;
      return { single: arr[zIdx] };
    }
    return std.bpf[areaType] || null;
  }

  function computeWeightedBpf(areaBreakdown, standardId, climateZone = '4C') {
    const std = ENERGY_TARGET_STANDARDS[standardId];
    let totalArea = 0;
    AREA_TYPES.forEach(t => {
      const a = Number(areaBreakdown[t]) || 0;
      if (a > 0) totalArea += a;
    });

    if (!std || !std.hasBpf || totalArea <= 0) {
      return { totalArea, bpfReg: null, bpfSite: null, bpfSingle: null };
    }

    if (std.hasClimateZone) {
      let weightedSum = 0;
      AREA_TYPES.forEach(t => {
        const a = Number(areaBreakdown[t]) || 0;
        if (a > 0) {
          const b = getBpfForAreaType(standardId, t, climateZone);
          if (b && b.single !== undefined) weightedSum += a * b.single;
        }
      });
      return { totalArea, bpfReg: null, bpfSite: null, bpfSingle: weightedSum / totalArea };
    }

    let sumReg = 0;
    let sumSite = 0;
    AREA_TYPES.forEach(t => {
      const a = Number(areaBreakdown[t]) || 0;
      if (a > 0) {
        const b = getBpfForAreaType(standardId, t, climateZone);
        if (b) {
          sumReg += a * b.reg;
          sumSite += a * b.total;
        }
      }
    });
    return {
      totalArea,
      bpfReg: sumReg / totalArea,
      bpfSite: sumSite / totalArea,
      bpfSingle: null
    };
  }

  function isDefaultRegulatedCategory(rawOrLabel) {
    const lower = String(rawOrLabel || '').toLowerCase();
    return !(lower.includes('receptacle') || lower.includes('misc'));
  }

  function computePvProductionKwh(params) {
    if (params.pvOverrideEnabled) {
      return Math.max(0, Number(params.pvOverrideKwh) || 0);
    }
    const area = Math.max(0, Number(params.netConditionedArea) || 0);
    const wPerSqFt = Math.max(0, Number(params.pvWattsPerSqFt) || 0);
    const kwhPerKwYr = Math.max(0, Number(params.pvKwhPerKwYr) || 0);
    return (area * wPerSqFt / 1000.0) * kwhPerKwYr;
  }

  /**
   * Pure calculation engine for Energy Targets.
   */
  function computeTargetAnalysis(input) {
    const {
      standardId = 'wsec_2021',
      climateZone = '4C',
      netConditionedArea = 0,
      areaBreakdown = {},
      elecRate = 0.1013,
      gasRate = 1.283,
      elecGhgLbPerMwh = 635.267,
      gasGhgKgPerMbtu = 53.11,
      dhwFactor = 1.0,
      pvWattsPerSqFt = 0.5,
      pvKwhPerKwYr = 1000,
      pvOverrideEnabled = false,
      pvOverrideKwh = 0,
      claimUnregulatedSavings = false,
      regulatedMap = {},
      endUses = [] // [{ raw, label, baseElecKwh, baseGasTherm, propElecKwh, propGasTherm }]
    } = input;

    const std = ENERGY_TARGET_STANDARDS[standardId] || ENERGY_TARGET_STANDARDS.wsec_2021;
    const area = Math.max(0, Number(netConditionedArea) || 0);
    const bpfResult = computeWeightedBpf(areaBreakdown, std.id, climateZone);

    const elecGhgKgPerKwh = (Math.max(0, Number(elecGhgLbPerMwh) || 0) / 1000.0) * CONVERSIONS.LB_TO_KG;
    const gasGhgKgPerTherm = Math.max(0, Number(gasGhgKgPerMbtu) || 0) * 0.1;

    const rows = endUses.map(eu => {
      const isRegulated = regulatedMap[eu.raw] !== undefined
        ? Boolean(regulatedMap[eu.raw])
        : isDefaultRegulatedCategory(eu.raw || eu.label);

      const baseElecKwh = Number(eu.baseElecKwh) || 0;
      const baseGasTherm = Number(eu.baseGasTherm) || 0;
      const baseElecKbtu = baseElecKwh * CONVERSIONS.KWH_TO_KBTU;
      const baseGasKbtu = baseGasTherm * CONVERSIONS.THERM_TO_KBTU;
      const baseTotalKbtu = baseElecKbtu + baseGasKbtu;
      const baseCost = baseElecKwh * elecRate + baseGasTherm * gasRate;
      const baseGhgKg = baseElecKwh * elecGhgKgPerKwh + baseGasTherm * gasGhgKgPerTherm;

      const modeledPropElecKwh = Number(eu.propElecKwh) || 0;
      const modeledPropGasTherm = Number(eu.propGasTherm) || 0;

      const isDhw = String(eu.raw || eu.label).toLowerCase().includes('service water heating');
      const dhwAdjusted = isDhw && Math.abs(dhwFactor - 1.0) > 1e-6;

      let propElecKwh = modeledPropElecKwh;
      let propGasTherm = modeledPropGasTherm;

      if (isDhw) {
        propElecKwh = modeledPropElecKwh * dhwFactor;
      }
      if (!isRegulated && !claimUnregulatedSavings) {
        propElecKwh = baseElecKwh;
        propGasTherm = baseGasTherm;
      }

      const propElecKbtu = propElecKwh * CONVERSIONS.KWH_TO_KBTU;
      const propGasKbtu = propGasTherm * CONVERSIONS.THERM_TO_KBTU;
      const propTotalKbtu = propElecKbtu + propGasKbtu;
      const propCost = propElecKwh * elecRate + propGasTherm * gasRate;
      const propGhgKg = propElecKwh * elecGhgKgPerKwh + propGasTherm * gasGhgKgPerTherm;

      return {
        raw: eu.raw,
        label: eu.label || eu.raw,
        isRegulated,
        isDhwAdjusted: dhwAdjusted,
        modeledPropElecKwh,
        baseElecKwh,
        baseGasTherm,
        baseElecKbtu,
        baseGasKbtu,
        baseTotalKbtu,
        baseEui: area > 0 ? baseTotalKbtu / area : 0,
        baseCost,
        baseCostPerSqFt: area > 0 ? baseCost / area : 0,
        baseGhgKg,
        propElecKwh,
        propGasTherm,
        propElecKbtu,
        propGasKbtu,
        propTotalKbtu,
        propEui: area > 0 ? propTotalKbtu / area : 0,
        propCost,
        propCostPerSqFt: area > 0 ? propCost / area : 0,
        propGhgKg
      };
    });

    const sumGroup = (filterFn) => rows.filter(filterFn).reduce((acc, r) => {
      acc.baseElecKwh += r.baseElecKwh;
      acc.baseGasTherm += r.baseGasTherm;
      acc.baseElecKbtu += r.baseElecKbtu;
      acc.baseGasKbtu += r.baseGasKbtu;
      acc.baseTotalKbtu += r.baseTotalKbtu;
      acc.baseCost += r.baseCost;
      acc.baseGhgKg += r.baseGhgKg;
      acc.propElecKwh += r.propElecKwh;
      acc.propGasTherm += r.propGasTherm;
      acc.propElecKbtu += r.propElecKbtu;
      acc.propGasKbtu += r.propGasKbtu;
      acc.propTotalKbtu += r.propTotalKbtu;
      acc.propCost += r.propCost;
      acc.propGhgKg += r.propGhgKg;
      return acc;
    }, {
      baseElecKwh: 0, baseGasTherm: 0, baseElecKbtu: 0, baseGasKbtu: 0, baseTotalKbtu: 0, baseCost: 0, baseGhgKg: 0,
      propElecKwh: 0, propGasTherm: 0, propElecKbtu: 0, propGasKbtu: 0, propTotalKbtu: 0, propCost: 0, propGhgKg: 0
    });

    const reg = sumGroup(r => r.isRegulated);
    const unreg = sumGroup(r => !r.isRegulated);
    const total = sumGroup(() => true);

    const pvKwh = computePvProductionKwh({
      netConditionedArea: area,
      pvWattsPerSqFt,
      pvKwhPerKwYr,
      pvOverrideEnabled,
      pvOverrideKwh
    });
    const pvKbtu = pvKwh * CONVERSIONS.KWH_TO_KBTU;
    const pvCost = pvKwh * elecRate;
    const pvGhgKg = pvKwh * elecGhgKgPerKwh;

    // C407 checks (site energy)
    let c407 = null;
    if (std.metricType === 'site_energy') {
      const bbre = reg.baseTotalKbtu;
      const bbue = unreg.baseTotalKbtu;
      const bbp = total.baseTotalKbtu;
      const pbp = total.propTotalKbtu;
      const bpfReg = bpfResult.bpfReg || 0;
      const bpfSite = bpfResult.bpfSite || 0;

      const regTargetKbtu = bbue + bpfReg * bbre;
      const pcit = bbp > 0 ? regTargetKbtu / bbp : 0;
      const pci = bbp > 0 ? pbp / bbp : 0;
      const regPass = bbp > 0 && pci <= pcit;

      const siteAllowedKbtu = bpfSite * bbp;
      const netProposedKbtu = pbp - pvKbtu;
      const siteRatio = bbp > 0 ? netProposedKbtu / bbp : 0;
      const sitePass = bbp > 0 && siteRatio <= bpfSite;

      c407 = {
        bbre, bbue, bbp, pbp,
        regCheck: {
          bpfReg,
          targetKbtu: regTargetKbtu,
          pcit,
          pci,
          margin: pcit - pci,
          pctBelowTarget: pcit > 0 ? ((pcit - pci) / pcit) * 100 : 0,
          pass: regPass
        },
        siteCheck: {
          bpfSite,
          allowedKbtu: siteAllowedKbtu,
          pvKwh,
          pvKbtu,
          netProposedKbtu,
          ratio: siteRatio,
          margin: bpfSite - siteRatio,
          pctBelowTarget: bpfSite > 0 ? ((bpfSite - siteRatio) / bpfSite) * 100 : 0,
          pass: sitePass
        }
      };
    }

    // LEED v4.1 checks (ASHRAE 90.1-2019 PRM: Cost + GHG)
    let leedV41 = null;
    if (std.id === 'leed_v41') {
      const bpf = bpfResult.bpfSingle || 0;

      // 90.1-2019 §4.2.1.1: multiply total cost by ratio of regulated to total energy for each fuel
      const baseElecRegRatio = total.baseElecKbtu > 0 ? reg.baseElecKbtu / total.baseElecKbtu : 0;
      const baseGasRegRatio = total.baseGasKbtu > 0 ? reg.baseGasKbtu / total.baseGasKbtu : 0;

      const baseTotalElecCost = total.baseElecKwh * elecRate;
      const baseTotalGasCost = total.baseGasTherm * gasRate;
      const bbrecCost = baseTotalElecCost * baseElecRegRatio + baseTotalGasCost * baseGasRegRatio;
      const bbuecCost = (baseTotalElecCost + baseTotalGasCost) - bbrecCost;
      const bbpCost = bbrecCost + bbuecCost;

      const targetCost = bbuecCost + bpf * bbrecCost;
      const pcitCost = bbpCost > 0 ? targetCost / bbpCost : 0;
      const pbpnreCost = total.propCost;
      const pbpCost = total.propCost - pvCost;
      const rawPciCost = bbpCost > 0 ? pbpCost / bbpCost : 0;
      const pvCreditCostRatio = bbpCost > 0 ? (pbpnreCost - pbpCost) / bbpCost : 0;
      const capPenaltyCost = pvCreditCostRatio > 0.05 ? (pvCreditCostRatio - 0.05) : 0;
      const pciCost = rawPciCost + capPenaltyCost;
      const pctBelowPcitCost = pcitCost > 0 ? ((pcitCost - pciCost) / pcitCost) * 100 : 0;

      // GHG emissions metric (same §4.2.1.1 split & 5% renewables cap)
      const baseTotalElecGhg = total.baseElecKwh * elecGhgKgPerKwh;
      const baseTotalGasGhg = total.baseGasTherm * gasGhgKgPerTherm;
      const bbreGhg = baseTotalElecGhg * baseElecRegRatio + baseTotalGasGhg * baseGasRegRatio;
      const bbueGhg = (baseTotalElecGhg + baseTotalGasGhg) - bbreGhg;
      const bbpGhg = bbreGhg + bbueGhg;

      const targetGhg = bbueGhg + bpf * bbreGhg;
      const pcitGhg = bbpGhg > 0 ? targetGhg / bbpGhg : 0;
      const pbpnreGhg = total.propGhgKg;
      const pbpGhg = total.propGhgKg - pvGhgKg;
      const rawPciGhg = bbpGhg > 0 ? pbpGhg / bbpGhg : 0;
      const pvCreditGhgRatio = bbpGhg > 0 ? (pbpnreGhg - pbpGhg) / bbpGhg : 0;
      const capPenaltyGhg = pvCreditGhgRatio > 0.05 ? (pvCreditGhgRatio - 0.05) : 0;
      const pciGhg = rawPciGhg + capPenaltyGhg;
      const pctBelowPcitGhg = pcitGhg > 0 ? ((pcitGhg - pciGhg) / pcitGhg) * 100 : 0;

      leedV41 = {
        bpf,
        cost: {
          bbrec: bbrecCost,
          bbuec: bbuecCost,
          bbp: bbpCost,
          target: targetCost,
          pcit: pcitCost,
          pbpnre: pbpnreCost,
          pbp: pbpCost,
          pvCost,
          pvCreditRatio: pvCreditCostRatio,
          capApplied: capPenaltyCost > 0,
          capPenalty: capPenaltyCost,
          pci: pciCost,
          pctBelowPcit: pctBelowPcitCost,
          pass: bbpCost > 0 && pciCost <= pcitCost
        },
        ghg: {
          bbre: bbreGhg,
          bbue: bbueGhg,
          bbp: bbpGhg,
          target: targetGhg,
          pcit: pcitGhg,
          pbpnre: pbpnreGhg,
          pbp: pbpGhg,
          pvGhgKg,
          pvCreditRatio: pvCreditGhgRatio,
          capApplied: capPenaltyGhg > 0,
          capPenalty: capPenaltyGhg,
          pci: pciGhg,
          pctBelowPcit: pctBelowPcitGhg,
          pass: bbpGhg > 0 && pciGhg <= pcitGhg
        }
      };
    }

    // LEED v4.0 check (no BPF, informational % cost improvement)
    let leedV40 = null;
    if (std.id === 'leed_v40') {
      const baseCost = total.baseCost;
      const netPropCost = total.propCost - pvCost;
      const pctImprovement = baseCost > 0 ? ((baseCost - netPropCost) / baseCost) * 100 : 0;
      leedV40 = {
        baselineCost: baseCost,
        proposedCost: total.propCost,
        pvCost,
        netProposedCost: netPropCost,
        costSavings: baseCost - netPropCost,
        pctImprovement
      };
    }

    return {
      standard: std,
      climateZone,
      area,
      bpf: bpfResult,
      rows,
      totals: { reg, unreg, total },
      pv: { kwh: pvKwh, kbtu: pvKbtu, cost: pvCost, ghgKg: pvGhgKg },
      c407,
      leedV41,
      leedV40
    };
  }

  // ===========================================================================
  // UI Controller (Browser-only)
  // ===========================================================================
  const uiState = {
    scenarios: [],
    loadedCsv: null,
    loadedFolder: null,
    selectedFolderName: '',
    standardId: 'wsec_2021',
    climateZone: '4C',
    netConditionedArea: 0,
    areaEditedByUser: false,
    areaBreakdown: Object.fromEntries(AREA_TYPES.map((t, i) => [t, i === 0 ? 0 : 0])),
    elecRate: 0.1013,
    gasRate: 1.283,
    elecGhgLbPerMwh: 635.267,
    gasGhgKgPerMbtu: 53.11,
    baselineScenario: '',
    proposedScenario: '',
    dhwFactor: 1.0,
    pvWattsPerSqFt: 0.5,
    pvKwhPerKwYr: 1000,
    pvOverrideEnabled: false,
    pvOverrideKwh: 0,
    claimUnregulatedSavings: false,
    regulatedMap: {},
    charts: {
      performance: null,
      endUse: null,
      waterfall: null
    }
  };

  function el(id) {
    return typeof document !== 'undefined' ? document.getElementById(id) : null;
  }

  function fmt(val, decimals = 2) {
    if (val === null || val === undefined || !Number.isFinite(val)) return '—';
    return Number(val).toLocaleString(undefined, {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals
    });
  }

  function parseLocalizedNumber(rawValue) {
    if (typeof rawValue !== 'string') rawValue = String(rawValue ?? '');
    const trimmed = rawValue.trim();
    if (!trimmed) return 0;

    const parts = new Intl.NumberFormat(undefined, { useGrouping: true }).formatToParts(12345.6);
    const decimalSeparator = parts.find(part => part.type === 'decimal')?.value || '.';
    const groupSeparator = parts.find(part => part.type === 'group')?.value;

    let normalized = trimmed.replace(/\u00a0|\u202f/g, '');
    if (groupSeparator) normalized = normalized.split(groupSeparator).join('');
    if (decimalSeparator !== '.') normalized = normalized.split(decimalSeparator).join('.');

    return Number(normalized.replace(/,/g, '').replace(/'/g, '').replace(/\s/g, '')) || 0;
  }

  function getThemeChartColors() {
    const isDark = typeof document !== 'undefined' && document.body.classList.contains('dark-theme');
    return {
      text: isDark ? '#F0F4F8' : '#1C242C',
      muted: isDark ? '#A0B0C0' : '#4F6173',
      grid: isDark ? 'rgba(255,255,255,0.08)' : 'rgba(28,36,44,0.08)',
      green: '#66A154',
      greenBright: '#8CBD3A',
      blue: '#4D76AD',
      teal: '#62B8A4',
      amber: '#D97706',
      red: '#DC2626',
      gray: isDark ? '#6C7D8E' : '#94A3B8'
    };
  }

  function syncUploadSlots() {
    const slotCsv = el('targets-slot-csv');
    const csvLabel = el('targets-csv-status-label');
    const clearCsv = el('targets-clear-csv-btn');
    if (slotCsv && csvLabel && clearCsv) {
      if (uiState.loadedCsv) {
        slotCsv.classList.add('active-loaded');
        csvLabel.innerHTML = `<strong>${uiState.loadedCsv.name}</strong> (${uiState.loadedCsv.scenarios.length} sc)`;
        clearCsv.classList.remove('hidden');
      } else {
        slotCsv.classList.remove('active-loaded');
        csvLabel.textContent = 'Drop CSV or choose';
        clearCsv.classList.add('hidden');
      }
    }

    const slotFolder = el('targets-slot-folder');
    const folderLabel = el('targets-folder-status-label');
    const clearFolder = el('targets-clear-folder-btn');
    if (slotFolder && folderLabel && clearFolder) {
      if (uiState.loadedFolder) {
        slotFolder.classList.add('active-loaded');
        folderLabel.innerHTML = `<strong>${uiState.loadedFolder.name}</strong> (${uiState.loadedFolder.rawScenarios.length} sc)`;
        clearFolder.classList.remove('hidden');
      } else {
        slotFolder.classList.remove('active-loaded');
        folderLabel.textContent = 'Drop model run folder';
        clearFolder.classList.add('hidden');
      }
    }
  }

  function pickDefaultScenarios() {
    const names = uiState.scenarios.map(s => s.scenarioName);
    if (names.length === 0) {
      uiState.baselineScenario = '';
      uiState.proposedScenario = '';
      return;
    }
    if (!names.includes(uiState.baselineScenario)) {
      const avg = uiState.scenarios.find(s => s.scenarioName.toLowerCase().includes('baseline avg'));
      const ab1 = uiState.scenarios.find(s => /(?:^|_)ab1$/i.test(s.rawScenarioName || s.scenarioName));
      uiState.baselineScenario = (avg || ab1 || uiState.scenarios[0]).scenarioName;
    }
    if (!names.includes(uiState.proposedScenario)) {
      const ap = uiState.scenarios.find(s => /(?:^|_)ap$/i.test(s.rawScenarioName || s.scenarioName));
      const alt = uiState.scenarios.find(s => s.scenarioName !== uiState.baselineScenario);
      uiState.proposedScenario = (ap || alt || uiState.scenarios[0]).scenarioName;
    }
  }

  function buildEndUseInputs() {
    const baseSc = uiState.scenarios.find(s => s.scenarioName === uiState.baselineScenario);
    const propSc = uiState.scenarios.find(s => s.scenarioName === uiState.proposedScenario);
    if (!baseSc || !propSc) return [];

    const catMap = new Map();
    const collect = (sc) => {
      Object.entries(sc.categoryMap || {}).forEach(([raw, val]) => {
        if (!catMap.has(raw)) {
          catMap.set(raw, { raw, label: val.label || raw });
        }
      });
    };
    collect(baseSc);
    collect(propSc);

    const list = [];
    catMap.forEach(({ raw, label }) => {
      const b = (baseSc.categoryMap && baseSc.categoryMap[raw]) || { elecKwh: 0, gasTherm: 0 };
      const p = (propSc.categoryMap && propSc.categoryMap[raw]) || { elecKwh: 0, gasTherm: 0 };
      if (Math.abs(b.elecKwh || 0) < 1e-9 && Math.abs(b.gasTherm || 0) < 1e-9 &&
          Math.abs(p.elecKwh || 0) < 1e-9 && Math.abs(p.gasTherm || 0) < 1e-9) {
        return;
      }
      list.push({
        raw,
        label,
        baseElecKwh: b.elecKwh || 0,
        baseGasTherm: b.gasTherm || 0,
        propElecKwh: p.elecKwh || 0,
        propGasTherm: p.gasTherm || 0
      });
    });
    return list;
  }

  function renderStandardAndAreaSection() {
    const std = ENERGY_TARGET_STANDARDS[uiState.standardId];
    const czWrap = el('targets-climate-zone-wrap');
    const metricNote = el('targets-metric-note');
    if (czWrap) czWrap.classList.toggle('hidden', !std.hasClimateZone);
    if (metricNote) metricNote.textContent = `Metric: ${std.metricNote}`;

    const areaInput = el('targets-conditioned-area');
    if (areaInput && document.activeElement !== areaInput) {
      areaInput.value = uiState.netConditionedArea > 0 ? fmt(Math.round(uiState.netConditionedArea), 0) : '';
    }

    const head = el('targets-area-table-head');
    const body = el('targets-area-table-body');
    const foot = el('targets-area-table-foot');
    const noteEl = el('targets-area-table-note');
    const checkEl = el('targets-area-check');
    if (!head || !body || !foot) return;

    const headerCells = ['Building Area Type', 'Area (ft²)', '% Total'];
    if (std.hasBpf) {
      if (std.hasClimateZone) {
        headerCells.push(`BPF (CZ ${uiState.climateZone})`);
      } else {
        headerCells.push('Regulated BPF', 'Total Site BPF');
      }
    }
    head.innerHTML = `<tr>${headerCells.map((h, i) => `<th class="${i > 0 ? 'num-col' : ''}">${h}</th>`).join('')}</tr>`;

    if (noteEl) {
      noteEl.textContent = std.hasBpf
        ? 'Include enclosed parking garage area in the building area type(s) it serves (split proportionally for mixed-use).'
        : 'LEED v4.0: no BPF applied.';
    }

    const bpfRes = computeWeightedBpf(uiState.areaBreakdown, std.id, uiState.climateZone);
    const totalRowArea = bpfRes.totalArea;

    body.replaceChildren(...AREA_TYPES.map(type => {
      const rowArea = Number(uiState.areaBreakdown[type]) || 0;
      const pct = totalRowArea > 0 ? (rowArea / totalRowArea) * 100 : 0;
      const tr = document.createElement('tr');
      if (rowArea <= 0) tr.classList.add('targets-row-dimmed');

      const tdName = document.createElement('td');
      tdName.textContent = type;
      tr.appendChild(tdName);

      const tdArea = document.createElement('td');
      tdArea.className = 'num-col';
      const inp = document.createElement('input');
      inp.type = 'number';
      inp.min = '0';
      inp.step = '1';
      inp.className = 'targets-area-row-input';
      inp.value = rowArea > 0 ? rowArea : '0';
      inp.addEventListener('change', () => {
        uiState.areaEditedByUser = true;
        uiState.areaBreakdown[type] = Math.max(0, Number(inp.value) || 0);
        renderAllCalculations();
      });
      tdArea.appendChild(inp);
      tr.appendChild(tdArea);

      const tdPct = document.createElement('td');
      tdPct.className = 'num-col';
      tdPct.textContent = `${fmt(pct, 1)}%`;
      tr.appendChild(tdPct);

      if (std.hasBpf) {
        const b = getBpfForAreaType(std.id, type, uiState.climateZone);
        if (std.hasClimateZone) {
          const tdBpf = document.createElement('td');
          tdBpf.className = 'num-col';
          tdBpf.textContent = b ? fmt(b.single, 2) : '—';
          tr.appendChild(tdBpf);
        } else {
          const tdReg = document.createElement('td');
          tdReg.className = 'num-col';
          tdReg.textContent = b ? fmt(b.reg, 2) : '—';
          const tdSite = document.createElement('td');
          tdSite.className = 'num-col';
          tdSite.textContent = b ? fmt(b.total, 2) : '—';
          tr.append(tdReg, tdSite);
        }
      }
      return tr;
    }));

    const footCells = [`<th>Total / Weighted BPF</th>`, `<th class="num-col">${fmt(totalRowArea, 0)}</th>`, `<th class="num-col">${totalRowArea > 0 ? '100.0%' : '0.0%'}</th>`];
    if (std.hasBpf) {
      if (std.hasClimateZone) {
        footCells.push(`<th class="num-col">${fmt(bpfRes.bpfSingle, 3)}</th>`);
      } else {
        footCells.push(`<th class="num-col">${fmt(bpfRes.bpfReg, 3)}</th>`, `<th class="num-col">${fmt(bpfRes.bpfSite, 3)}</th>`);
      }
    }
    foot.innerHTML = `<tr>${footCells.join('')}</tr>`;

    // No mismatch warning: the area-type allocation may intentionally differ
    // from the net conditioned area used for EUI calculations.
    if (checkEl) { checkEl.textContent = ''; checkEl.className = 'targets-area-check hidden'; }

  }

  function renderScenarioSelectors() {
    const baseSel = el('targets-baseline-select');
    const propSel = el('targets-proposed-select');
    if (!baseSel || !propSel) return;

    const buildOpts = (sel, selected) => {
      sel.replaceChildren(...uiState.scenarios.map(sc => {
        const opt = document.createElement('option');
        opt.value = sc.scenarioName;
        opt.textContent = sc.scenarioName;
        opt.selected = sc.scenarioName === selected;
        return opt;
      }));
      sel.value = selected || '';
    };
    buildOpts(baseSel, uiState.baselineScenario);
    buildOpts(propSel, uiState.proposedScenario);
  }

  function renderAdjustmentsUI(analysis) {
    const dhwNote = el('targets-dhw-note');
    if (dhwNote) {
      const cop = 1 / uiState.dhwFactor;
      const input = el('targets-dhw-factor');
      if (input && document.activeElement !== input) input.value = cop.toFixed(2);
      if (cop < 1) {
        dhwNote.className = 'targets-adj-note warn';
        dhwNote.textContent = '⚠ COP below 1.00 increases proposed DHW electricity. Verify the overall system performance.';
      } else {
        dhwNote.className = 'targets-adj-note';
        dhwNote.textContent = `Adjusted proposed DHW electricity = modeled electricity ÷ ${fmt(cop, 2)} COP. COP 1.00 = no adjustment.`;
      }
    }

    const pvResult = el('targets-pv-result');
    if (pvResult) {
      if (uiState.pvOverrideEnabled) {
        pvResult.textContent = `Direct override: ${fmt(analysis.pv.kwh, 0)} kWh/yr`;
      } else {
        pvResult.textContent = `${fmt(analysis.pv.kwh, 0)} kWh/yr = ${fmt(uiState.netConditionedArea, 0)} ft² × ${uiState.pvWattsPerSqFt} W/ft² ÷ 1,000 × ${fmt(uiState.pvKwhPerKwYr, 0)} kWh/kW-yr`;
      }
    }

    const unregNote = el('targets-unreg-note');
    if (unregNote) {
      if (uiState.claimUnregulatedSavings) {
        unregNote.className = 'targets-adj-note warn';
        unregNote.textContent = 'Using modeled unregulated loads. Documentation is required to claim unregulated load savings.';
      } else {
        unregNote.className = 'targets-adj-note';
        unregNote.textContent = 'Off (default): proposed unregulated energy is set equal to baseline unregulated energy.';
      }
    }
  }

  function renderEndUseTable(analysis) {
    const tbody = el('targets-enduse-body');
    const tfoot = el('targets-enduse-foot');
    if (!tbody || !tfoot) return;

    tbody.replaceChildren(...analysis.rows.map(row => {
      const tr = document.createElement('tr');
      if (!row.isRegulated) tr.classList.add('targets-unreg-row');

      const tdName = document.createElement('td');
      tdName.className = 'cat-col';
      tdName.textContent = row.label;
      if (row.isDhwAdjusted) {
        const badge = document.createElement('span');
        badge.className = 'targets-adj-badge';
        badge.textContent = 'adj.';
        tdName.append(' ', badge);
      }
      tr.appendChild(tdName);

      const tdReg = document.createElement('td');
      tdReg.className = 'center-col';
      const cb = document.createElement('input');
      cb.type = 'checkbox';
      cb.checked = row.isRegulated;
      cb.title = 'Checked = Regulated end-use';
      cb.addEventListener('change', () => {
        uiState.regulatedMap[row.raw] = cb.checked;
        renderAllCalculations();
      });
      tdReg.appendChild(cb);
      tr.appendChild(tdReg);

      const addNumCell = (text) => {
        const td = document.createElement('td');
        td.className = 'num-col';
        td.textContent = text;
        tr.appendChild(td);
      };

      // Baseline
      addNumCell(fmt(row.baseElecKwh, 0));
      addNumCell(fmt(row.baseGasTherm, 0));
      addNumCell(fmt(row.baseTotalKbtu / 1000, 1));
      addNumCell(fmt(row.baseEui, 1));
      addNumCell(`$${fmt(row.baseCostPerSqFt, 2)}`);

      // Proposed
      const tdPropElec = document.createElement('td');
      tdPropElec.className = 'num-col';
      if (row.isDhwAdjusted) {
        tdPropElec.innerHTML = `<div>${fmt(row.propElecKwh, 0)}</div><div class="targets-struck">${fmt(row.modeledPropElecKwh, 0)}</div>`;
      } else {
        tdPropElec.textContent = fmt(row.propElecKwh, 0);
      }
      tr.appendChild(tdPropElec);

      addNumCell(fmt(row.propGasTherm, 0));
      addNumCell(fmt(row.propTotalKbtu / 1000, 1));
      addNumCell(fmt(row.propEui, 1));
      addNumCell(`$${fmt(row.propCostPerSqFt, 2)}`);

      return tr;
    }));

    const makeFooterRow = (label, grp, cls = '') => {
      const area = analysis.area;
      const bEui = area > 0 ? grp.baseTotalKbtu / area : 0;
      const pEui = area > 0 ? grp.propTotalKbtu / area : 0;
      const bCostSf = area > 0 ? grp.baseCost / area : 0;
      const pCostSf = area > 0 ? grp.propCost / area : 0;
      return `<tr class="${cls}">
        <td class="cat-col" colspan="2">${label}</td>
        <td class="num-col">${fmt(grp.baseElecKwh, 0)}</td>
        <td class="num-col">${fmt(grp.baseGasTherm, 0)}</td>
        <td class="num-col">${fmt(grp.baseTotalKbtu / 1000, 1)}</td>
        <td class="num-col">${fmt(bEui, 1)}</td>
        <td class="num-col">$${fmt(bCostSf, 2)}</td>
        <td class="num-col">${fmt(grp.propElecKwh, 0)}</td>
        <td class="num-col">${fmt(grp.propGasTherm, 0)}</td>
        <td class="num-col">${fmt(grp.propTotalKbtu / 1000, 1)}</td>
        <td class="num-col">${fmt(pEui, 1)}</td>
        <td class="num-col">$${fmt(pCostSf, 2)}</td>
      </tr>`;
    };

    tfoot.innerHTML =
      makeFooterRow('Regulated Energy', analysis.totals.reg) +
      makeFooterRow('Unregulated Energy', analysis.totals.unreg) +
      makeFooterRow('Total Energy', analysis.totals.total, 'result-total-row');
  }

  function renderCheckPanels(analysis) {
    const container = el('targets-checks-container');
    if (!container) return;

    if (analysis.c407) {
      const c = analysis.c407;
      const r = c.regCheck;
      const s = c.siteCheck;
      const line = (label, value, emphasis = false) => `<div class="targets-step-row${emphasis ? ' targets-step-key' : ''}"><span>${label}</span><strong>${value}</strong></div>`;
      const block = (title, note, pass, rows, margin) => `
        <section class="targets-check-panel ${pass ? 'pass' : 'fail'}">
          <div class="targets-check-header"><div><h4>${title}</h4><p class="targets-check-note">${note}</p></div></div>
          <div class="targets-step-list">${rows.join('')}</div>
          <div class="targets-step-outcome ${pass ? 'pass' : 'fail'}">${pass ? '✓ COMPLIES' : '✗ DOES NOT COMPLY'} · margin ${fmt(margin, 3)}</div>
        </section>`;
      container.innerHTML = `<div class="targets-checks-grid">
        ${block('Regulated Site Energy', 'C407.3 item 2.1 · renewables and unregulated savings excluded', r.pass, [
          line('Baseline regulated (BBRE)', `${fmt(c.bbre / 1000, 0)} MBtu`),
          line('Baseline unregulated (BBUE)', `${fmt(c.bbue / 1000, 0)} MBtu`),
          line('Baseline total (BBP)', `${fmt(c.bbp / 1000, 0)} MBtu`),
          line('Regulated BPF (weighted)', fmt(r.bpfReg, 3)),
          line('Target = BBUE + BPF × BBRE', `${fmt(r.targetKbtu / 1000, 0)} MBtu`),
          line('Proposed building (PBP)', `${fmt(c.pbp / 1000, 0)} MBtu`),
          line('PCIt = Target ÷ BBP', fmt(r.pcit, 3), true),
          line('PCI = PBP ÷ BBP', fmt(r.pci, 3), true)
        ], r.margin)}
        ${block('Total Site Energy', 'C407.3 item 2.2 · includes eligible renewables', s.pass, [
          line('Baseline total (BBP)', `${fmt(c.bbp / 1000, 0)} MBtu`),
          line('Site energy target (weighted)', fmt(s.bpfSite, 3)),
          line('Allowed = target × BBP', `${fmt(s.allowedKbtu / 1000, 0)} MBtu`),
          line('Proposed building (PBP)', `${fmt(c.pbp / 1000, 0)} MBtu`),
          line('Solar PV credit', `−${fmt(s.pvKbtu / 1000, 1)} MBtu`),
          line('Net proposed = PBP − PV', `${fmt(s.netProposedKbtu / 1000, 0)} MBtu`),
          line('Target ratio', fmt(s.bpfSite, 3), true),
          line('Net proposed ÷ BBP', fmt(s.ratio, 3), true)
        ], s.margin)}
      </div>`;
    } else if (analysis.leedV41) {
      const l = analysis.leedV41, mc = l.cost, mg = l.ghg;
      const line = (label, value, key = false) => `<div class="targets-step-row${key ? ' targets-step-key' : ''}"><span>${label}</span><strong>${value}</strong></div>`;
      const panel = (title, note, m, unit, scale, isGHG) => `<section class="targets-check-panel ${m.pass ? 'pass' : 'fail'}">
        <div class="targets-check-header"><div><h4>${title}</h4><p class="targets-check-note">${note}</p></div></div>
        <div class="targets-step-list">
          ${line(`Baseline regulated ${isGHG ? 'emissions' : 'cost'} (BBRE)`, `${isGHG ? '' : '$'}${fmt(m.bbre / scale, isGHG ? 1 : 0)} ${unit}`)}
          ${line(`Baseline unregulated ${isGHG ? 'emissions' : 'cost'} (BBUE)`, `${isGHG ? '' : '$'}${fmt(m.bbue / scale, isGHG ? 1 : 0)} ${unit}`)}
          ${line('Baseline total (BBP)', `${isGHG ? '' : '$'}${fmt(m.bbp / scale, isGHG ? 1 : 0)} ${unit}`)}
          ${line('BPF (weighted)', fmt(l.bpf, 3))}
          ${line('PCIt = (BBUE + BPF × BBRE) ÷ BBP', fmt(m.pcit, 3), true)}
          ${line('Proposed after renewable adjustment', `${isGHG ? '' : '$'}${fmt(m.pbp / scale, isGHG ? 1 : 0)} ${unit}`)}
          ${line('PCI = adjusted proposed ÷ BBP', fmt(m.pci, 3), true)}
          ${line('Improvement below PCIt', `${fmt(m.pctBelowPcit, 1)}%`, true)}
          ${m.capApplied ? line('Renewable cap adjustment', `+${fmt(m.capPenalty, 3)} PCI`) : ''}
        </div><div class="targets-step-outcome ${m.pass ? 'pass' : 'fail'}">${m.pass ? '✓ PCI ≤ PCIt' : '✗ PCI > PCIt'} · margin ${fmt(m.pcit - m.pci, 3)}</div>
      </section>`;
      container.innerHTML = `<div class="targets-checks-grid">
        ${panel('LEED v4.1 Energy Cost', 'ASHRAE 90.1-2019 PRM · ACP 111 · energy cost metric', mc, '/yr', 1, false)}
        ${panel('LEED v4.1 GHG Emissions', 'ASHRAE 90.1-2019 PRM · ACP 111 · emissions metric', mg, 'MT', 1000, true)}
      </div>`;
    } else if (analysis.leedV40) {
      const v = analysis.leedV40;
      const line = (label, value, key = false) => `<div class="targets-step-row${key ? ' targets-step-key' : ''}"><span>${label}</span><strong>${value}</strong></div>`;
      container.innerHTML = `<div class="targets-checks-grid"><section class="targets-check-panel info">
        <div class="targets-check-header"><div><h4>LEED v4.0 Energy Cost Improvement</h4><p class="targets-check-note">Annual energy cost improvement · no BPF applied</p></div></div>
        <div class="targets-step-list">
          ${line('Baseline annual energy cost', `$${fmt(v.baselineCost, 0)}/yr`)}
          ${line('Proposed annual energy cost', `$${fmt(v.proposedCost, 0)}/yr`)}
          ${line('Solar PV cost credit', `−$${fmt(v.pvCost, 0)}/yr`)}
          ${line('Net proposed = proposed − PV', `$${fmt(v.netProposedCost, 0)}/yr`)}
          ${line('Savings = baseline − net proposed', `$${fmt(v.costSavings, 0)}/yr`)}
          ${line('Improvement = savings ÷ baseline', `${fmt(v.pctImprovement, 1)}%`, true)}
        </div><div class="targets-step-outcome">${fmt(v.pctImprovement, 1)}% cost improvement · compare with LEED v4 point thresholds</div>
      </section></div>`;
    }
  }

  function polishOtherTargetChecks() {
    const root = el('targets-checks-container');
    if (!root) return;
    root.querySelectorAll('.targets-check-panel').forEach(panel => {
      if (panel.querySelector('.targets-step-list')) return;
      const header = panel.querySelector('.targets-check-header h4');
      if (header) {
        const title = header.textContent;
        header.textContent = title.replace(/^\d+\.\s*/, '').replace(/\s*\(90\.1.*$/, '');
        if (title.includes('90.1') || title.includes('LEED v4.0')) {
          const note = document.createElement('p');
          note.className = 'targets-check-note';
          note.textContent = title.includes('LEED v4.0') ? 'Annual energy cost improvement · no BPF applied' : 'ASHRAE 90.1-2019 PRM · ACP 111';
          header.after(note);
        }
      }
      const formula = panel.querySelector('.targets-check-formula');
      const metrics = panel.querySelector('.targets-check-metrics');
      if (metrics) {
        metrics.classList.add('targets-step-list');
        const isGHG = header?.textContent.includes('GHG');
        metrics.querySelectorAll(':scope > div').forEach(row => {
          row.classList.add('targets-step-row');
          const span = row.querySelector('span');
          if (!span) return;
          const key = span.textContent.trim();
          const labels = {
            BBUE: isGHG ? 'Baseline unregulated emissions (BBUE)' : 'Baseline unregulated cost (BBUEC)',
            BBRE: isGHG ? 'Baseline regulated emissions (BBRE)' : 'Baseline regulated cost (BBREC)',
            BBP: 'Baseline total (BBP)',
            BPF: 'Building performance factor (weighted)',
            PCIt: isGHG ? 'PCIt = (BBUE GHG + BPF × BBRE GHG) ÷ BBP GHG' : 'PCIt = (BBUEC + BPF × BBREC) ÷ BBP',
            PCI: 'PCI = proposed after PV adjustment ÷ BBP',
            'Proposed − PV': 'Proposed after renewable credit',
            '% Below PCIt': 'Improvement below PCIt',
            'Cost Savings': 'Annual energy cost savings',
            'Percent Savings': 'Cost improvement = (baseline − net proposed) ÷ baseline',
            'Baseline Cost': 'Baseline annual energy cost',
            'Proposed Cost': 'Proposed annual energy cost',
            'PV Cost': 'Solar PV cost credit',
            'Net Proposed Cost': 'Net proposed = proposed − PV',
            '% Cost Improvement': '% improvement = (baseline − net proposed) ÷ baseline'
          };
          if (labels[key]) span.textContent = labels[key];
          if (['PCIt','PCI','% Below PCIt','Percent Savings'].includes(key)) row.classList.add('targets-step-key');
        });
      }
      formula?.remove();
      const margin = panel.querySelector('.targets-check-margin');
      if (margin) {
        margin.classList.add('targets-step-outcome');
        margin.classList.add(panel.classList.contains('pass') ? 'pass' : panel.classList.contains('fail') ? 'fail' : '');
      }
    });
  }

  function destroyCharts() {
    Object.keys(uiState.charts).forEach(k => {
      if (uiState.charts[k]) {
        uiState.charts[k].destroy();
        uiState.charts[k] = null;
      }
    });
  }

  const targetValueLabels = {
    id: 'targetValueLabels',
    afterDatasetsDraw(chart, args, opts) {
      if (!opts || !opts.enabled) return;
      const { ctx, chartArea } = chart;
      ctx.save(); ctx.fillStyle = opts.color || '#334155'; ctx.font = '600 10px sans-serif';
      chart.data.datasets.forEach((dataset, di) => {
        if (dataset.hidden || dataset.label === 'Target') return;
        const meta = chart.getDatasetMeta(di);
        meta.data.forEach((element, i) => {
          const raw = dataset.data[i];
          const val = Array.isArray(raw) ? raw[1] - raw[0] : raw;
          if (!Number.isFinite(val)) return;
          const pos = element.tooltipPosition();
          const text = Number(val).toLocaleString(undefined, { maximumFractionDigits: opts.decimals ?? 2 });
          if (chart.options.indexAxis === 'y') {
            ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
            ctx.fillText(text, Math.min(pos.x + 5, chartArea.right - 38), pos.y);
          } else {
            ctx.textAlign = 'center'; ctx.textBaseline = 'bottom';
            ctx.fillText(text, pos.x, Math.max(chartArea.top + 12, element.y - 4));
          }
        });
      });
      ctx.restore();
    }
  };

  function renderCharts(analysis) {
    if (typeof Chart === 'undefined') return;
    destroyCharts();
    const colors = getThemeChartColors();

    // 1. Performance vs. Target (horizontal bar with target marker & green zone)
    const perfCanvas = el('targets-chart-performance');
    if (perfCanvas) {
      let labels = [];
      let actuals = [];
      let targets = [];
      if (analysis.c407) {
        labels = ['Regulated PCI', 'Total Site Ratio'];
        actuals = [analysis.c407.regCheck.pci, analysis.c407.siteCheck.ratio];
        targets = [analysis.c407.regCheck.pcit, analysis.c407.siteCheck.bpfSite];
      } else if (analysis.leedV41) {
        labels = ['Energy Cost PCI', 'GHG Emissions PCI'];
        actuals = [analysis.leedV41.cost.pci, analysis.leedV41.ghg.pci];
        targets = [analysis.leedV41.cost.pcit, analysis.leedV41.ghg.pcit];
      } else if (analysis.leedV40) {
        labels = ['Net Cost / Baseline'];
        const ratio = analysis.leedV40.baselineCost > 0 ? analysis.leedV40.netProposedCost / analysis.leedV40.baselineCost : 0;
        actuals = [ratio];
        targets = [1.0];
      }

      const maxAxis = Math.max(1.05, ...actuals, ...targets) * 1.1;
      const greenZonePlugin = {
        id: 'targetZonePlugin',
        beforeDatasetsDraw(chart) {
          const { ctx, chartArea, scales } = chart;
          if (!chartArea || !scales.y || !scales.x) return;
          ctx.save();
          targets.forEach((tgt, idx) => {
            const yCenter = scales.y.getPixelForValue(idx);
            const bandH = Math.min(44, (chartArea.bottom - chartArea.top) / Math.max(1, labels.length) * 0.72);
            const xZero = scales.x.getPixelForValue(0);
            const xTgt = scales.x.getPixelForValue(tgt);
            ctx.fillStyle = 'rgba(102, 161, 84, 0.14)';
            ctx.fillRect(xZero, yCenter - bandH / 2, xTgt - xZero, bandH);
          });
          ctx.restore();
        },
        afterDatasetsDraw(chart) {
          const { ctx, chartArea, scales } = chart;
          if (!chartArea || !scales.y || !scales.x) return;
          ctx.save();
          targets.forEach((tgt, idx) => {
            const yCenter = scales.y.getPixelForValue(idx);
            const bandH = Math.min(44, (chartArea.bottom - chartArea.top) / Math.max(1, labels.length) * 0.72);
            const xTgt = scales.x.getPixelForValue(tgt);
            ctx.strokeStyle = colors.text;
            ctx.lineWidth = 2.5;
            ctx.beginPath();
            ctx.moveTo(xTgt, yCenter - bandH / 2);
            ctx.lineTo(xTgt, yCenter + bandH / 2);
            ctx.stroke();
            ctx.fillStyle = colors.text;
            ctx.font = '600 11px sans-serif';
            ctx.textAlign = 'left';
            ctx.textBaseline = 'bottom';
            ctx.fillText(`Target ${fmt(tgt, 3)}`, Math.min(xTgt + 5, chartArea.right - 76), yCenter - bandH / 2 - 3);
          });
          ctx.restore();
        }
      };

      uiState.charts.performance = new Chart(perfCanvas.getContext('2d'), {
        type: 'bar',
        data: {
          labels,
          datasets: [{
            label: 'Proposed Ratio / PCI',
            data: actuals,
            backgroundColor: actuals.map((v, i) => v <= targets[i] ? colors.greenBright : colors.red),
            barThickness: 22
          }]
        },
        options: {
          indexAxis: 'y',
          responsive: true,
          maintainAspectRatio: false,
          scales: {
            x: { min: 0, max: Number(maxAxis.toFixed(2)), grid: { color: colors.grid }, ticks: { color: colors.muted } },
            y: { grid: { display: false }, ticks: { color: colors.text } }
          },
          plugins: {
            targetValueLabels: { enabled: true, color: colors.text, decimals: 3 },
            legend: { display: false },
            tooltip: {
              callbacks: {
                afterLabel: (ctx) => `Target: ${fmt(targets[ctx.dataIndex], 3)}`
              }
            }
          }
        },
        plugins: [greenZonePlugin, targetValueLabels]
      });
    }

    // 2. End-Use Comparison (Baseline vs Proposed intensity; kBtu/ft² for C407, $/ft² for LEED)
    const endUseCanvas = el('targets-chart-enduse');
    if (endUseCanvas) {
      const isCost = analysis.standard.metricType === 'energy_cost';
      const unitLabel = isCost ? '$/ft²' : 'kBtu/ft²';
      const labels = analysis.rows.map(r => r.label);
      const baseVals = analysis.rows.map(r => isCost ? r.baseCostPerSqFt : r.baseEui);
      const propVals = analysis.rows.map(r => isCost ? r.propCostPerSqFt : r.propEui);

      uiState.charts.endUse = new Chart(endUseCanvas.getContext('2d'), {
        type: 'bar',
        data: {
          labels,
          datasets: [
            {
              label: 'Baseline',
              data: baseVals,
              backgroundColor: analysis.rows.map(r => r.isRegulated ? colors.blue : colors.gray)
            },
            {
              label: 'Proposed',
              data: propVals,
              backgroundColor: analysis.rows.map(r => /receptacle equipment/i.test(r.label) ? '#cbd5e1' : (r.isRegulated ? colors.greenBright : colors.amber))
            }
          ]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          scales: {
            x: { grid: { display: false }, ticks: { color: colors.muted, maxRotation: 40, minRotation: 20 } },
            y: {
              title: { display: true, text: unitLabel, color: colors.muted },
              grid: { color: colors.grid },
              ticks: { color: colors.muted }
            }
          },
          plugins: {
            targetValueLabels: { enabled: true, color: colors.text, decimals: 1 },
            legend: { labels: { color: colors.text } },
            tooltip: {
              callbacks: {
                afterBody: (items) => {
                  const row = analysis.rows[items[0].dataIndex];
                  return row && !row.isRegulated ? ['(Unregulated end-use)'] : [];
                }
              }
            }
          }
        },
        plugins: [targetValueLabels]
      });
    }

    // 3. Path to Target (Waterfall chart)
    const wfCanvas = el('targets-chart-waterfall');
    if (wfCanvas) {
      const isCost = analysis.standard.metricType === 'energy_cost';
      const unitLabel = isCost ? '$/yr' : 'MBtu';
      const valOf = (r, isBase) => isCost ? (isBase ? r.baseCost : r.propCost) : ((isBase ? r.baseTotalKbtu : r.propTotalKbtu) / 1000);

      const baseTotal = isCost ? analysis.totals.total.baseCost : (analysis.totals.total.baseTotalKbtu / 1000);
      const propTotal = isCost ? analysis.totals.total.propCost : (analysis.totals.total.propTotalKbtu / 1000);
      const pvCredit = isCost ? analysis.pv.cost : (analysis.pv.kbtu / 1000);
      const netProp = propTotal - pvCredit;

      const deltas = analysis.rows.map(r => ({
        label: r.label,
        delta: valOf(r, false) - valOf(r, true)
      })).sort((a, b) => Math.abs(b.delta) - Math.abs(a.delta));

      const top5 = deltas.slice(0, 5);
      const restDelta = deltas.slice(5).reduce((s, d) => s + d.delta, 0);

      const wfLabels = ['Baseline', ...top5.map(d => d.label)];
      const wfRanges = [[0, baseTotal]];
      const wfColors = [colors.blue];
      let running = baseTotal;

      top5.forEach(d => {
        const next = running + d.delta;
        wfRanges.push([Math.min(running, next), Math.max(running, next)]);
        wfColors.push(d.delta <= 0 ? colors.green : colors.red);
        running = next;
      });

      if (deltas.length > 5) {
        const next = running + restDelta;
        wfLabels.push('Other end-uses');
        wfRanges.push([Math.min(running, next), Math.max(running, next)]);
        wfColors.push(restDelta <= 0 ? colors.green : colors.red);
        running = next;
      }

      wfLabels.push('Proposed');
      wfRanges.push([0, propTotal]);
      wfColors.push(colors.teal);

      wfLabels.push('Solar PV');
      wfRanges.push([Math.min(propTotal, netProp), Math.max(propTotal, netProp)]);
      wfColors.push(colors.greenBright);

      wfLabels.push('Net Proposed');
      wfRanges.push([0, netProp]);
      wfColors.push(colors.greenBright);

      let targetVal = null;
      if (analysis.c407) {
        targetVal = analysis.c407.siteCheck.allowedKbtu / 1000;
      } else if (analysis.leedV41) {
        targetVal = analysis.leedV41.cost.pcit * analysis.leedV41.cost.bbp;
      }

      const targetLinePlugin = {
        id: 'wfTargetLine',
        afterDatasetsDraw(chart) {
          if (targetVal === null) return;
          const { ctx, chartArea, scales } = chart;
          if (!chartArea || !scales.y) return;
          const yPx = scales.y.getPixelForValue(targetVal);
          ctx.save();
          ctx.setLineDash([6, 4]);
          ctx.strokeStyle = colors.text;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(chartArea.left, yPx);
          ctx.lineTo(chartArea.right, yPx);
          ctx.stroke();
          ctx.fillStyle = colors.text;
          ctx.font = '600 11px sans-serif';
          ctx.fillText(`Target: ${fmt(targetVal, 0)} ${unitLabel}`, chartArea.left + 8, Math.max(chartArea.top + 12, yPx - 6));
          ctx.restore();
        }
      };

      uiState.charts.waterfall = new Chart(wfCanvas.getContext('2d'), {
        type: 'bar',
        data: {
          labels: wfLabels,
          datasets: [{
            label: unitLabel,
            data: wfRanges,
            backgroundColor: wfColors
          }]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          scales: {
            x: { grid: { display: false }, ticks: { color: colors.muted, maxRotation: 40, minRotation: 20 } },
            y: {
              title: { display: true, text: unitLabel, color: colors.muted },
              grid: { color: colors.grid },
              ticks: { color: colors.muted }
            }
          },
          plugins: {
            targetValueLabels: { enabled: true, color: colors.text, decimals: 0 },
            legend: { display: false }
          }
        },
        plugins: [targetLinePlugin, targetValueLabels]
      });
    }
  }

  function renderAllCalculations() {
    renderStandardAndAreaSection();
    const workspace = el('targets-workspace');
    if (!workspace) return;

    if (!uiState.scenarios || uiState.scenarios.length === 0) {
      workspace.classList.add('hidden');
      destroyCharts();
      return;
    }

    workspace.classList.remove('hidden');
    renderScenarioSelectors();

    const analysis = computeTargetAnalysis({
      standardId: uiState.standardId,
      climateZone: uiState.climateZone,
      netConditionedArea: uiState.netConditionedArea,
      areaBreakdown: uiState.areaBreakdown,
      elecRate: uiState.elecRate,
      gasRate: uiState.gasRate,
      elecGhgLbPerMwh: uiState.elecGhgLbPerMwh,
      gasGhgKgPerMbtu: uiState.gasGhgKgPerMbtu,
      dhwFactor: uiState.dhwFactor,
      pvWattsPerSqFt: uiState.pvWattsPerSqFt,
      pvKwhPerKwYr: uiState.pvKwhPerKwYr,
      pvOverrideEnabled: uiState.pvOverrideEnabled,
      pvOverrideKwh: uiState.pvOverrideKwh,
      claimUnregulatedSavings: uiState.claimUnregulatedSavings,
      regulatedMap: uiState.regulatedMap,
      endUses: buildEndUseInputs()
    });

    renderAdjustmentsUI(analysis);
    renderEndUseTable(analysis);
    renderCheckPanels(analysis);
    polishOtherTargetChecks();
    renderCharts(analysis);
  }

  function bindEvents() {
    const stdSelect = el('targets-standard-select');
    if (stdSelect) {
      stdSelect.replaceChildren(...Object.values(ENERGY_TARGET_STANDARDS).map(std => {
        const opt = document.createElement('option');
        opt.value = std.id;
        opt.textContent = std.label;
        opt.selected = std.id === uiState.standardId;
        return opt;
      }));
      stdSelect.addEventListener('change', () => {
        uiState.standardId = stdSelect.value;
        renderAllCalculations();
      });
    }

    const czSelect = el('targets-climate-zone-select');
    if (czSelect) {
      czSelect.replaceChildren(...CLIMATE_ZONES.map(z => {
        const opt = document.createElement('option');
        opt.value = z;
        opt.textContent = z;
        opt.selected = z === uiState.climateZone;
        return opt;
      }));
      czSelect.addEventListener('change', () => {
        uiState.climateZone = czSelect.value;
        renderAllCalculations();
      });
    }

    const areaInput = el('targets-conditioned-area');
    if (areaInput) {
      areaInput.addEventListener('change', () => {
        const val = Math.max(0, parseLocalizedNumber(areaInput.value));
        uiState.netConditionedArea = val;
        areaInput.value = val > 0 ? fmt(Math.round(val), 0) : '';
        if (!uiState.areaEditedByUser) {
          AREA_TYPES.forEach((t, idx) => { uiState.areaBreakdown[t] = idx === 0 ? val : 0; });
        }
        renderAllCalculations();
      });
    }

    const bindRate = (id, key, syncShared) => {
      const inp = el(id);
      if (!inp) return;
      inp.addEventListener('change', () => {
        const val = Number(inp.value);
        if (!Number.isFinite(val) || val < 0) {
          inp.value = uiState[key];
          return;
        }
        uiState[key] = val;
        if (syncShared && root.CBECC_SHARED && typeof root.CBECC_SHARED.setUtilityRates === 'function') {
          root.CBECC_SHARED.setUtilityRates(uiState.elecRate, uiState.gasRate, 'targets');
        }
        renderAllCalculations();
      });
    };
    bindRate('targets-elec-rate', 'elecRate', true);
    bindRate('targets-gas-rate', 'gasRate', true);
    bindRate('targets-elec-ghg', 'elecGhgLbPerMwh', false);
    bindRate('targets-gas-ghg', 'gasGhgKgPerMbtu', false);

    const baseSel = el('targets-baseline-select');
    if (baseSel) {
      baseSel.addEventListener('change', () => {
        uiState.baselineScenario = baseSel.value;
        renderAllCalculations();
      });
    }
    const propSel = el('targets-proposed-select');
    if (propSel) {
      propSel.addEventListener('change', () => {
        uiState.proposedScenario = propSel.value;
        renderAllCalculations();
      });
    }

    const dhwInput = el('targets-dhw-factor');
    if (dhwInput) {
      dhwInput.addEventListener('change', () => {
        const cop = Number(dhwInput.value);
        if (!Number.isFinite(cop) || cop <= 0) {
          dhwInput.setCustomValidity('Overall system COP must be greater than zero.');
          dhwInput.reportValidity();
          dhwInput.value = (1 / uiState.dhwFactor).toFixed(2);
          return;
        }
        dhwInput.setCustomValidity('');
        uiState.dhwFactor = 1 / cop;
        dhwInput.value = cop.toFixed(2);
        renderAllCalculations();
      });
    }

    const pvWatts = el('targets-pv-watts');
    const pvYield = el('targets-pv-yield');
    const pvOverrideCb = el('targets-pv-override-cb');
    const pvOverrideInput = el('targets-pv-override-kwh');
    if (pvWatts) {
      pvWatts.addEventListener('change', () => {
        uiState.pvWattsPerSqFt = Math.max(0, Number(pvWatts.value) || 0);
        renderAllCalculations();
      });
    }
    if (pvYield) {
      pvYield.addEventListener('change', () => {
        uiState.pvKwhPerKwYr = Math.max(0, Number(pvYield.value) || 0);
        renderAllCalculations();
      });
    }
    if (pvOverrideCb && pvOverrideInput) {
      pvOverrideCb.addEventListener('change', () => {
        uiState.pvOverrideEnabled = pvOverrideCb.checked;
        pvOverrideInput.disabled = !uiState.pvOverrideEnabled;
        if (uiState.pvOverrideEnabled && !uiState.pvOverrideKwh) {
          uiState.pvOverrideKwh = Math.round(computePvProductionKwh({
            netConditionedArea: uiState.netConditionedArea,
            pvWattsPerSqFt: uiState.pvWattsPerSqFt,
            pvKwhPerKwYr: uiState.pvKwhPerKwYr
          }));
          pvOverrideInput.value = uiState.pvOverrideKwh;
        }
        renderAllCalculations();
      });
      pvOverrideInput.addEventListener('change', () => {
        uiState.pvOverrideKwh = Math.max(0, Number(pvOverrideInput.value) || 0);
        renderAllCalculations();
      });
    }

    const unregCb = el('targets-unreg-cb');
    if (unregCb) {
      unregCb.addEventListener('change', () => {
        uiState.claimUnregulatedSavings = unregCb.checked;
        renderAllCalculations();
      });
    }

    // Shared upload buttons delegating to app.js
    const getActions = () => root.CBECC_SHARED && root.CBECC_SHARED.appActions;
    const bindUpload = () => {
      const csvInput = el('targets-browser-csv-input');
      const browseCsv = el('targets-browse-csv-btn');
      const sampleCsv = el('targets-load-sample-csv-btn');
      const clearCsv = el('targets-clear-csv-btn');
      const dropCsv = el('targets-drop-zone-csv');

      if (browseCsv && csvInput) {
        browseCsv.addEventListener('click', () => csvInput.click());
        csvInput.addEventListener('change', e => {
          const actions = getActions();
          if (e.target.files.length > 0 && actions) actions.handleCsvFile(e.target.files[0]);
        });
      }
      if (sampleCsv) sampleCsv.addEventListener('click', () => { const a = getActions(); if (a) a.loadSampleCsv(); });
      if (clearCsv) clearCsv.addEventListener('click', () => { const a = getActions(); if (a) a.clearCsvSelection(); });
      if (dropCsv) {
        dropCsv.addEventListener('dragover', e => { e.preventDefault(); dropCsv.classList.add('dragover'); });
        dropCsv.addEventListener('dragleave', () => dropCsv.classList.remove('dragover'));
        dropCsv.addEventListener('drop', e => {
          e.preventDefault();
          dropCsv.classList.remove('dragover');
          const a = getActions();
          if (a && e.dataTransfer.files.length > 0) a.handleCsvFile(e.dataTransfer.files[0]);
        });
      }

      const folderInput = el('targets-browser-folder-input');
      const browseFolder = el('targets-browse-folder-btn');
      const sampleFolder = el('targets-load-sample-folder-btn');
      const clearFolder = el('targets-clear-folder-btn');
      const dropFolder = el('targets-drop-zone-folder');

      if (browseFolder && folderInput) {
        browseFolder.addEventListener('click', () => folderInput.click());
        folderInput.addEventListener('change', e => {
          const a = getActions();
          if (e.target.files.length > 0 && a) a.handleFolderFiles(e.target.files);
        });
      }
      if (sampleFolder) sampleFolder.addEventListener('click', () => { const a = getActions(); if (a) a.loadExampleData(); });
      if (clearFolder) clearFolder.addEventListener('click', () => { const a = getActions(); if (a) a.clearFolderSelection(); });
      if (dropFolder) {
        dropFolder.addEventListener('dragover', e => { e.preventDefault(); dropFolder.classList.add('dragover'); });
        dropFolder.addEventListener('dragleave', () => dropFolder.classList.remove('dragover'));
        dropFolder.addEventListener('drop', e => {
          e.preventDefault();
          dropFolder.classList.remove('dragover');
          const a = getActions();
          if (a && a.collectDroppedFiles) {
            a.collectDroppedFiles(e.dataTransfer).then(files => {
              if (files.length > 0) a.handleFolderFiles(files);
            });
          }
        });
      }
    };
    bindUpload();

    const themeBtn = el('theme-toggle-btn');
    if (themeBtn) {
      themeBtn.addEventListener('click', () => {
        setTimeout(() => {
          if (el('targets-view') && !el('targets-view').classList.contains('hidden')) {
            renderAllCalculations();
          }
        }, 50);
      });
    }
  }

  const TargetsModule = {
    CONVERSIONS,
    AREA_TYPES,
    CLIMATE_ZONES,
    ENERGY_TARGET_STANDARDS,
    getBpfForAreaType,
    computeWeightedBpf,
    isDefaultRegulatedCategory,
    computePvProductionKwh,
    computeTargetAnalysis,

    init: function () {
      bindEvents();
      const actions = root.CBECC_SHARED && root.CBECC_SHARED.appActions;
      if (actions && typeof actions.getState === 'function') {
        this.onSharedDataUpdated(actions.getState());
      } else {
        renderStandardAndAreaSection();
      }
    },

    render: function () {
      syncUploadSlots();
      renderAllCalculations();
    },

    onUtilityRatesUpdated: function (elecRate, gasRate) {
      uiState.elecRate = elecRate;
      uiState.gasRate = gasRate;
      const eInp = el('targets-elec-rate');
      const gInp = el('targets-gas-rate');
      if (eInp) eInp.value = elecRate;
      if (gInp) gInp.value = gasRate;
      renderAllCalculations();
    },

    onSharedDataUpdated: function (payload) {
      if (!payload) return;
      uiState.scenarios = payload.scenarios || [];
      uiState.loadedCsv = payload.loadedCsv || null;
      uiState.loadedFolder = payload.loadedFolder || null;
      uiState.selectedFolderName = payload.selectedFolderName || '';

      if (payload.buildingArea > 0 && !uiState.areaEditedByUser) {
        uiState.netConditionedArea = payload.buildingArea;
        AREA_TYPES.forEach((t, idx) => { uiState.areaBreakdown[t] = idx === 0 ? payload.buildingArea : 0; });
      } else if (uiState.netConditionedArea === 0 && payload.buildingArea > 0) {
        uiState.netConditionedArea = payload.buildingArea;
      }

      pickDefaultScenarios();
      syncUploadSlots();
      renderAllCalculations();
    }
  };

  if (typeof window !== 'undefined') {
    window.TargetsModule = TargetsModule;
  }
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = TargetsModule;
  }
})(typeof window !== 'undefined' ? window : globalThis);
