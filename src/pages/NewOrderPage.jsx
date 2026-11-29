import React, { useEffect, useMemo, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, LayoutDashboard } from 'lucide-react';
import Header from '../components/Header';
import OrderHeader from '../components/order/OrderHeader';
import PlateTabs from '../components/order/PlateTabs';
import PlateForm from '../components/order/PlateForm';
import OrderActionsBar from '../components/order/OrderActionsBar';
import OrderSummary from '../components/order/OrderSummary';
import OrderReviewModal from '../components/order/OrderReviewModal';
import CostBreakdownCard from '../components/CostBreakdownCard';
import SpecSheetModal from '../components/SpecSheetModal';
import ReferenceViewerModal from '../components/ReferenceViewerModal';
import useOrderDraft, {
  makePlate,
  resolvePlate,
  orderToDraft,
  COPY_SAME,
  COPY_CUSTOM
} from '../hooks/useOrderDraft';
import { calculateMachiningCost, UNITS } from '../utils/costingCalculator';
import { api } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import QuoteShare from '../components/order/QuoteShare';

const money = (value) => `₹${(value || 0).toLocaleString('en-IN')}`;

const formatDate = (iso) => {
  const d = new Date(`${iso}T00:00:00`);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
};

export default function NewOrderPage() {
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const isEdit = Boolean(id);
  const { user } = useAuth();
  const customerOrgId = searchParams.get('customer');

  const { state, dispatch } = useOrderDraft({ persist: !isEdit });
  const { header, unit, plates } = state;

  const [loading, setLoading] = useState(isEdit);
  const [loadError, setLoadError] = useState('');
  const [editable, setEditable] = useState(true);
  const [serverOrder, setServerOrder] = useState(null);

  const [errors, setErrors] = useState({});
  const [reviewOpen, setReviewOpen] = useState(false);
  const [specOpen, setSpecOpen] = useState(false);
  const [refOpen, setRefOpen] = useState(false);

  const [busy, setBusy] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [submitted, setSubmitted] = useState(null);

  useEffect(() => {
    if (isEdit || !user?.name || header.enteredByName) return;
    dispatch({ type: 'SET_HEADER', patch: { enteredByName: user.name } });
  }, [isEdit, user?.name, header.enteredByName, dispatch]);

  useEffect(() => {
    if (!id) return undefined;

    let cancelled = false;
    setLoading(true);
    setLoadError('');

    api(`/orders/${id}`)
      .then((data) => {
        if (cancelled) return;
        setServerOrder(data.order);
        setEditable(data.editable);
        dispatch({ type: 'LOAD_ORDER', ...orderToDraft(data.order) });
      })
      .catch((err) => {
        if (!cancelled) setLoadError(err.message);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [id, dispatch]);

  const first = plates[0];
  const active = plates.find((p) => p.id === state.activePlateId) || first;
  const activeIndex = plates.findIndex((p) => p.id === active.id);
  const activeResolved = resolvePlate(active, first);
  const activeCosting = calculateMachiningCost({ ...activeResolved, unit });

  const rows = useMemo(
    () =>
      plates.map((plate, index) => {
        const resolved = resolvePlate(plate, first);
        const costing = calculateMachiningCost({ ...resolved, unit });
        const qty = parseInt(resolved.quantity, 10) || 1;
        return {
          plate,
          resolved,
          costing,
          qty,
          index,
          lineTotal: (costing.totalCost || 0) * qty
        };
      }),
    [plates, first, unit]
  );

  const orderTotal = rows.reduce((sum, row) => sum + row.lineTotal, 0);

  const updatePlate = (plateId, patch) =>
    dispatch({ type: 'UPDATE_PLATE', id: plateId, patch });

  const handleUnitChange = (nextUnit) => dispatch({ type: 'SET_UNIT', unit: nextUnit });

  const handleApplyPreset = (plateId) => (presetL, presetB, presetH) => {
    const factor = UNITS[unit]?.factorToMm || 1;
    updatePlate(plateId, {
      length: String(parseFloat((presetL / factor).toFixed(2))),
      breadth: String(parseFloat((presetB / factor).toFixed(2))),
      height: String(parseFloat((presetH / factor).toFixed(2)))
    });
  };

  const handleAddPlate = () => {
    const plate = makePlate({
      copyMode: COPY_SAME,
      length: first.length,
      breadth: first.breadth,
      height: first.height
    });
    dispatch({ type: 'ADD_PLATE', plate });
    setErrors((prev) => ({ ...prev, plates: {} }));
  };

  const handleCopyModeChange = (plateId, mode) => {
    if (mode === COPY_CUSTOM) {
      updatePlate(plateId, {
        copyMode: mode,
        material: first.material,
        description: first.description,
        accuracy: first.accuracy,
        finish: first.finish,
        chamfer: first.chamfer,
        grindingRequired: first.grindingRequired,
        grindingType: first.grindingType,
        grindingAccuracy: first.grindingAccuracy,
        quantity: first.quantity
      });
    } else {
      updatePlate(plateId, { copyMode: mode });
    }
  };

  const validate = () => {
    const next = {};

    if (!header.customerOrderNo.trim()) {
      next.customerOrderNo = 'Enter the customer order number';
    }
    if (!header.enteredByName.trim()) {
      next.enteredByName = 'Enter who is placing this order';
    }

    const plateErrors = {};
    plates.forEach((plate, index) => {
      const ok =
        parseFloat(plate.length) > 0 &&
        parseFloat(plate.breadth) > 0 &&
        parseFloat(plate.height) > 0;
      if (!ok) plateErrors[plate.id] = `Plate ${index + 1}: enter length, breadth and height`;
    });
    if (Object.keys(plateErrors).length > 0) next.plates = plateErrors;

    return next;
  };

  const handleReview = () => {
    const next = validate();
    setErrors(next);

    if (next.plates) {
      const firstBad = plates.find((plate) => next.plates[plate.id]);
      if (firstBad) dispatch({ type: 'SET_ACTIVE', id: firstBad.id });
      return;
    }
    if (Object.keys(next).length > 0) return;

    setSubmitError('');
    setReviewOpen(true);
  };

  const buildPayload = () => ({
    customerOrderNo: header.customerOrderNo.trim(),
    enteredByName: header.enteredByName.trim(),
    orderDate: header.orderDate,
    unit,
    ...(user?.role === 'admin' && !isEdit && customerOrgId
      ? { customerOrgId }
      : {}),
    plates: plates.map((plate) => ({
      copyMode: plate.copyMode,
      length: plate.length,
      breadth: plate.breadth,
      height: plate.height,
      material: plate.material,
      description: plate.description,
      accuracy: plate.accuracy,
      finish: plate.finish,
      chamfer: plate.chamfer,
      grindingRequired: plate.grindingRequired,
      grindingType: plate.grindingType,
      grindingAccuracy: plate.grindingAccuracy,
      quantity: plate.quantity
    }))
  });

  const handleSubmit = async () => {
    setBusy(true);
    setSubmitError('');

    try {
      const payload = buildPayload();
      let orderId = id;

      if (orderId) {
        await api(`/orders/${orderId}`, { method: 'PATCH', body: payload });
      } else {
        const created = await api('/orders', { method: 'POST', body: payload });
        orderId = created.order.id;
      }

      const { order } = await api(`/orders/${orderId}/submit`, { method: 'POST' });
      setSubmitted(order);
      setReviewOpen(false);

      try {
        localStorage.removeItem('pm.orderDraft.v1');
      } catch {
        /* ignore */
      }
    } catch (err) {
      setSubmitError(err.message);
    } finally {
      setBusy(false);
    }
  };


  if (loading) return <div className="page-loading">Loading order…</div>;

  if (submitted) {
    return (
      <div className="app-container">
        <main className="main-content">
          <div className="glass-panel success-card">
            <CheckCircle2 size={44} color="var(--accent-emerald)" />
            <h1>Order submitted</h1>
            <p className="success-sub">
              Order {submitted.customerOrderNo} · {formatDate(submitted.orderDate)} · entered by{' '}
              {submitted.enteredByName}
            </p>

            <div className="success-number">
              <span>Our acceptance number</span>
              <strong>{submitted.acceptanceNo}</strong>
            </div>

            <div className="success-meta">
              <div>
                <span>Plates</span>
                <strong>{submitted.plates.length}</strong>
              </div>
              <div>
                <span>Total</span>
                <strong>{money(submitted.total)}</strong>
              </div>
              <div>
                <span>Status</span>
                <strong>{submitted.status}</strong>
              </div>
            </div>

            <div className="success-actions">
              <Link className="btn-primary" to="/">
                <LayoutDashboard size={15} />
                <span>Back to dashboard</span>
              </Link>
            </div>

            <QuoteShare order={submitted} user={user} />
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="app-container">
      <Header
        unit={unit}
        onUnitChange={handleUnitChange}
        onOpenReference={() => setRefOpen(true)}
        onOpenSpecSheet={() => setSpecOpen(true)}
      />

      <main className="main-content">
        <div className="order-topline">
          <Link to="/" className="back-link">
            <ArrowLeft size={14} />
            Dashboard
          </Link>
          <span>
            {isEdit
              ? `Editing order ${serverOrder?.acceptanceNo || serverOrder?.customerOrderNo || ''}`
              : 'New order'}
            {serverOrder?.paymentStatus && (
              <span className={`status-pill status-pay-${serverOrder.paymentStatus.toLowerCase().replace('_', '-')}`} style={{ marginLeft: '0.5rem' }}>
                {serverOrder.paymentStatus}
              </span>
            )}
          </span>
        </div>

        {loadError && <div className="notice" style={{ marginBottom: '1rem' }}>{loadError}</div>}
        {!editable && !loadError && (
          <div className="notice" style={{ marginBottom: '1rem' }}>
            This order is locked — payment received or the order has already been processed.
            You can view it but not change it.
          </div>
        )}

        <OrderHeader
          dateLabel={formatDate(header.orderDate)}
          orderNo={header.customerOrderNo}
          enteredBy={header.enteredByName}
          onChangeOrderNo={(value) =>
            dispatch({ type: 'SET_HEADER', patch: { customerOrderNo: value } })
          }
          onChangeEnteredBy={(value) =>
            dispatch({ type: 'SET_HEADER', patch: { enteredByName: value } })
          }
          errors={errors}
        />

        <PlateTabs
          plates={plates}
          activeId={active.id}
          onSelect={(plateId) => dispatch({ type: 'SET_ACTIVE', id: plateId })}
          onRemove={(plateId) => dispatch({ type: 'REMOVE_PLATE', id: plateId })}
        />

        <div className="grid-workspace">
          <div className="order-main">
            <PlateForm
              key={active.id}
              plate={active}
              index={activeIndex}
              resolved={activeResolved}
              costing={activeCosting}
              unit={unit}
              error={errors.plates?.[active.id]}
              onChange={(field, value) => updatePlate(active.id, { [field]: value })}
              onCopyModeChange={(mode) => handleCopyModeChange(active.id, mode)}
              onApplyPreset={handleApplyPreset(active.id)}
            />

            <OrderActionsBar
              onAddPlate={handleAddPlate}
              onSubmit={handleReview}
              submitDisabled={!editable}
            />
          </div>

          <aside className="order-side">
            <CostBreakdownCard
              showActions={false}
              costing={activeCosting}
              material={activeResolved.material}
              description={activeResolved.description}
              accuracy={activeResolved.accuracy}
              finish={activeResolved.finish}
              chamfer={activeResolved.chamfer}
              grindingRequired={activeResolved.grindingRequired}
              grindingType={activeResolved.grindingType}
              grindingAccuracy={activeResolved.grindingAccuracy}
              quantity={activeResolved.quantity}
              onChangeQuantity={(qty) => updatePlate(active.id, { quantity: qty })}
              onOpenSpecSheet={() => setSpecOpen(true)}
            />

            <OrderSummary
              rows={rows}
              total={orderTotal}
              activeId={active.id}
              onSelect={(plateId) => dispatch({ type: 'SET_ACTIVE', id: plateId })}
            />
          </aside>
        </div>
      </main>

      <OrderReviewModal
        isOpen={reviewOpen}
        onClose={() => !busy && setReviewOpen(false)}
        header={header}
        dateLabel={formatDate(header.orderDate)}
        unit={unit}
        rows={rows}
        total={orderTotal}
        onSubmit={handleSubmit}
        busy={busy}
        error={submitError}
      />

      <SpecSheetModal
        isOpen={specOpen}
        onClose={() => setSpecOpen(false)}
        costing={activeCosting}
        length={active.length}
        breadth={active.breadth}
        height={active.height}
        unit={unit}
        material={activeResolved.material}
        description={activeResolved.description}
        accuracy={activeResolved.accuracy}
        finish={activeResolved.finish}
        chamfer={activeResolved.chamfer}
        grindingRequired={activeResolved.grindingRequired}
        grindingType={activeResolved.grindingType}
        grindingAccuracy={activeResolved.grindingAccuracy}
        quantity={activeResolved.quantity}
      />

      <ReferenceViewerModal isOpen={refOpen} onClose={() => setRefOpen(false)} />
    </div>
  );
}
