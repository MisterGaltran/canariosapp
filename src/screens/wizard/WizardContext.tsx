import React, {
  createContext,
  useContext,
  useState,
  useMemo,
  useCallback,
  useEffect,
  ReactNode,
} from 'react';
import { Sex, NomenclatureFamily, ID } from '../../types/common';

export interface WizardState {
  // Passo 1 — anilha e espécie
  federationSigla: string;
  clubCode: string;
  breederNumber: string;
  sequential: string;
  year: number;
  speciesCode: string;
  nomenclatureFamily: NomenclatureFamily;
  bitolaMm: number;
  ringColor: string;

  // Passo 2 — identidade e genealogia
  birthDate: string; // ISO
  sex: Sex;
  fatherId: ID | null;
  motherId: ID | null;

  // Passo 3 — notas
  notes: string;
}

export interface WizardPrefill {
  state: Partial<WizardState>;

  // Quando o wizard foi aberto a partir de um clutch, guardamos para que o
  // passo final possa atualizar chickBirdIds após salvar a ave.
  linkedClutch?: {
    pairId: ID;
    clutchId: ID;
  };
}

const initial: WizardState = {
  federationSigla: 'FOB',
  clubCode: '',
  breederNumber: '',
  sequential: '',
  year: new Date().getUTCFullYear(),
  speciesCode: '',
  nomenclatureFamily: 'CC',
  bitolaMm: 0,
  ringColor: '',
  birthDate: '',
  sex: Sex.Indeterminado,
  fatherId: null,
  motherId: null,
  notes: '',
};

interface WizardContextValue {
  state: WizardState;
  linkedClutch: WizardPrefill['linkedClutch'] | null;
  update: (patch: Partial<WizardState>) => void;
  reset: () => void;
}

const WizardContext = createContext<WizardContextValue | null>(null);

export function WizardProvider({
  children,
  prefill,
}: {
  children: ReactNode;
  prefill?: WizardPrefill;
}) {
  const [state, setState] = useState<WizardState>({ ...initial, ...(prefill?.state ?? {}) });
  const [linkedClutch, setLinkedClutch] = useState(prefill?.linkedClutch ?? null);

  // Se prefill mudar (ex: reentrada no wizard com outros params), reaplicamos.
  useEffect(() => {
    if (prefill) {
      setState({ ...initial, ...prefill.state });
      setLinkedClutch(prefill.linkedClutch ?? null);
    }
  }, [prefill]);

  const update = useCallback(
    (patch: Partial<WizardState>) => setState((s) => ({ ...s, ...patch })),
    [],
  );
  const reset = useCallback(() => {
    setState(initial);
    setLinkedClutch(null);
  }, []);

  const value = useMemo<WizardContextValue>(
    () => ({ state, linkedClutch, update, reset }),
    [state, linkedClutch, update, reset],
  );

  return <WizardContext.Provider value={value}>{children}</WizardContext.Provider>;
}

export function useWizard(): WizardContextValue {
  const ctx = useContext(WizardContext);
  if (!ctx) throw new Error('useWizard deve ser usado dentro de WizardProvider');
  return ctx;
}
