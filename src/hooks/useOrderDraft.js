import { useEffect, useReducer } from 'react';
import { UNITS } from '../utils/costingCalculator';

const STORAGE_KEY = 'pm.orderDraft.v1';
const PROFILE_KEY = 'pm.enteredBy';

export const COPY_SAME = 'SAME_AS_FIRST';
export const COPY_CUSTOM = 'CUSTOM';

const today = () => new Date().toISOString().slice(0, 10);

const newId = () =>
  globalThis.crypto?.randomUUID
    ? globalThis.crypto.randomUUID()
    : `plate_${Date.now()}_${Math.random().toString(16).slice(2)}`;

export function makePlate(overrides = {}) {
  return {
    id: newId(),
    copyMode: COPY_CUSTOM,
    length: '200',
    breadth: '150',
    height: '25',
    material: 'MS',
    description: 'Punch',
    accuracy: '1mm',
    finish: 'milling',
    chamfer: false,
    grindingRequired: false,
    grindingType: 'surface',
    grindingAccuracy: '0.1',
    quantity: 1,
    ...overrides
  };
}

/** Converts a saved server order into the local draft shape. */
export function orderToDraft(order) {
  return {
    header: {
      customerOrderNo: order.customerOrderNo || '',
      enteredByName: order.enteredByName || '',
      orderDate: order.orderDate || today()
    },
    unit: UNITS[order.unit] ? order.unit : 'mm',
    plates: order.plates.map((plate) => ({
      id: plate.id,
      copyMode: plate.seq === 1 ? COPY_CUSTOM : plate.copyMode,
      length: String(plate.length),
      breadth: String(plate.breadth),
      height: String(plate.height),
      material: plate.material,
      description: plate.description,
      accuracy: plate.accuracy,
      finish: plate.finish,
      chamfer: plate.chamfer,
      grindingRequired: plate.grindingRequired,
      grindingType: plate.grindingType || 'surface',
      grindingAccuracy: plate.grindingAccuracy || '0.1',
      quantity: plate.quantity
    })),
    activePlateId: order.plates[0]?.id
  };
}

const convert = (value, fromUnit, toUnit) => {
  const n = parseFloat(value);
  if (!Number.isFinite(n)) return value;
  const mm = n * (UNITS[fromUnit]?.factorToMm || 1);
  return String(parseFloat((mm / (UNITS[toUnit]?.factorToMm || 1)).toFixed(2)));
};

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed.plates) || parsed.plates.length === 0) return null;
    const activeExists = parsed.plates.some((p) => p.id === parsed.activePlateId);
    return {
      header: {
        customerOrderNo: '',
        enteredByName: '',
        orderDate: today(),
        ...parsed.header
      },
      unit: UNITS[parsed.unit] ? parsed.unit : 'mm',
      plates: parsed.plates,
      activePlateId: activeExists ? parsed.activePlateId : parsed.plates[0].id
    };
  } catch {
    return null;
  }
}

function createInitialState() {
  const stored = loadState();
  if (stored) return stored;

  const plate = makePlate();
  let enteredByName = '';
  try {
    enteredByName = localStorage.getItem(PROFILE_KEY) || '';
  } catch {
    enteredByName = '';
  }

  return {
    header: { customerOrderNo: '', enteredByName, orderDate: today() },
    unit: 'mm',
    plates: [plate],
    activePlateId: plate.id
  };
}

function reducer(state, action) {
  switch (action.type) {
    case 'SET_HEADER':
      return { ...state, header: { ...state.header, ...action.patch } };

    case 'LOAD_ORDER':
      return {
        ...state,
        header: { ...state.header, ...action.header },
        unit: action.unit,
        plates: action.plates,
        activePlateId: action.activePlateId
      };

    case 'SET_UNIT':
      if (action.unit === state.unit) return state;
      return {
        ...state,
        unit: action.unit,
        plates: state.plates.map((p) => ({
          ...p,
          length: convert(p.length, state.unit, action.unit),
          breadth: convert(p.breadth, state.unit, action.unit),
          height: convert(p.height, state.unit, action.unit)
        }))
      };

    case 'UPDATE_PLATE':
      return {
        ...state,
        plates: state.plates.map((p) => (p.id === action.id ? { ...p, ...action.patch } : p))
      };

    case 'ADD_PLATE':
      return {
        ...state,
        plates: [...state.plates, action.plate],
        activePlateId: action.plate.id
      };

    case 'REMOVE_PLATE': {
      if (state.plates.length <= 1) return state;
      const plates = state.plates.filter((p) => p.id !== action.id);
      const stillThere = plates.some((p) => p.id === state.activePlateId);
      return { ...state, plates, activePlateId: stillThere ? state.activePlateId : plates[0].id };
    }

    case 'SET_ACTIVE':
      return { ...state, activePlateId: action.id };

    case 'RESET': {
      const plate = makePlate();
      return {
        header: {
          customerOrderNo: '',
          enteredByName: state.header.enteredByName,
          orderDate: today()
        },
        unit: state.unit,
        plates: [plate],
        activePlateId: plate.id
      };
    }

    default:
      return state;
  }
}

export default function useOrderDraft({ persist = true } = {}) {
  const [state, dispatch] = useReducer(reducer, undefined, createInitialState);

  useEffect(() => {
    if (!persist) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      /* storage full or private mode — the draft simply won't persist */
    }
  }, [state, persist]);

  useEffect(() => {
    const name = state.header.enteredByName?.trim();
    if (name) {
      try {
        localStorage.setItem(PROFILE_KEY, name);
      } catch {
        /* ignore */
      }
    }
  }, [state.header.enteredByName]);

  return { state, dispatch };
}

/**
 * A plate set to "same as first" keeps only its own dimensions; every
 * machining parameter is taken from plate 1 at render/calculation time.
 */
export function resolvePlate(plate, first) {
  if (!first || plate.id === first.id || plate.copyMode !== COPY_SAME) return plate;
  return {
    ...plate,
    material: first.material,
    description: first.description,
    accuracy: first.accuracy,
    finish: first.finish,
    chamfer: first.chamfer,
    grindingRequired: first.grindingRequired,
    grindingType: first.grindingType,
    grindingAccuracy: first.grindingAccuracy,
    quantity: first.quantity
  };
}
