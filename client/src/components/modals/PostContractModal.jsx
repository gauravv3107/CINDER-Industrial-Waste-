/**
 * @module PostContractModal
 * @author Developer 1 (Front-End & UX Integration Lead)
 * @description Thermal Exchange & Offtake Contract creation/edit modal on Matchmaker (Operator CRUD).
 */
import React, { useState, useEffect } from 'react';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';
import { Input } from '../ui/Input';
import { Select } from '../ui/Select';
import { useMatch } from '../../context/MatchContext';
import { useToast } from '../../context/ToastContext';
import { validateExchangeForm } from '../../utils/validation';
import { Flame, AlertCircle } from 'lucide-react';

const DEFAULT_FORM = {
  name: '',
  type: 'District Energy Network',
  city: 'Ashburn, VA',
  heatDemandMW: 1.5,
  inletC: 58,
  offtakeRatePerMWh: 38,
  continuityPct: 95,
  operatingProfile: '24/7 continuous baseload',
  pipeCorridor: 'Route 28 municipal utility easement',
  flowCapacityLps: 32,
  leadTimeWeeks: 4,
  contactPerson: 'Elena Rostova, PE',
  tags: 'District loop, Continuous offtake, High delta-T',
  iconType: 'building',
};

export function PostContractModal({ isOpen, onClose, initialExchange = null }) {
  const { createExchange, updateExchange } = useMatch();
  const { addToast } = useToast();

  const isEditMode = Boolean(initialExchange);
  const [formData, setFormData] = useState(DEFAULT_FORM);
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setErrors({});
    setServerError('');
    if (initialExchange) {
      setFormData({
        name: initialExchange.name || '',
        type: initialExchange.type || 'District Energy Network',
        city: initialExchange.city || 'Ashburn, VA',
        heatDemandMW: initialExchange.heatDemandMW ?? 1.5,
        inletC: initialExchange.inletC ?? 58,
        offtakeRatePerMWh: initialExchange.offtakeRatePerMWh ?? 38,
        continuityPct: initialExchange.continuityPct ?? 95,
        operatingProfile: initialExchange.operatingProfile || '24/7 continuous baseload',
        pipeCorridor: initialExchange.pipeCorridor || 'Route 28 municipal utility easement',
        flowCapacityLps: initialExchange.flowCapacityLps ?? 32,
        leadTimeWeeks: initialExchange.leadTimeWeeks ?? 4,
        contactPerson: initialExchange.contactPerson || 'Elena Rostova, PE',
        tags: Array.isArray(initialExchange.tags) ? initialExchange.tags.join(', ') : '',
        iconType: initialExchange.iconType || 'building',
      });
    } else {
      setFormData(DEFAULT_FORM);
    }
  }, [isOpen, initialExchange]);

  const handleField = (field, value) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[field];
        return next;
      });
    }
    if (serverError) setServerError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const validationErrors = validateExchangeForm(formData);
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    setIsSubmitting(true);
    setServerError('');
    try {
      const payload = {
        ...formData,
        heatDemandMW: Number(formData.heatDemandMW),
        inletC: Number(formData.inletC),
        offtakeRatePerMWh: Number(formData.offtakeRatePerMWh),
        continuityPct: Number(formData.continuityPct),
        flowCapacityLps: Number(formData.flowCapacityLps),
        leadTimeWeeks: Number(formData.leadTimeWeeks),
        tags: String(formData.tags || '')
          .split(',')
          .map((t) => t.trim())
          .filter(Boolean),
      };

      if (isEditMode) {
        await updateExchange(initialExchange.id, payload);
      } else {
        await createExchange(payload);
      }
      onClose();
    } catch (err) {
      if (Array.isArray(err.errors) && err.errors.length > 0) {
        const mapped = {};
        err.errors.forEach((item) => {
          if (item.field) mapped[item.field] = item.message;
        });
        setErrors(mapped);
      }
      setServerError(err.message || 'Failed to save thermal exchange contract.');
      addToast(err.message || 'Failed to save thermal exchange', 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={isEditMode ? 'Edit Thermal Exchange Contract' : 'Add Thermal Exchange / Offtake Site'}
      subtitle="Publish or update a heat sink facility for $geoNear thermodynamic matching"
      size="lg"
      ariaLabel="Thermal Exchange Contract Modal"
    >
      <form onSubmit={handleSubmit} noValidate className="space-y-4 text-xs">
        {serverError && (
          <div
            role="alert"
            className="p-3 rounded-element bg-rose-500/10 border border-rose-500/30 text-xs text-rose-500 flex items-center gap-2"
          >
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{serverError}</span>
          </div>
        )}

        <Input
          label="Facility / Offtake Partner Name"
          placeholder="e.g. Loudoun Municipal Aquatics & District Loop"
          value={formData.name}
          onChange={(e) => handleField('name', e.target.value)}
          error={errors.name}
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Select
            label="Facility Type"
            value={formData.type}
            onChange={(e) => {
              const type = e.target.value;
              let iconType = 'building';
              if (type.includes('Greenhouse')) iconType = 'leaf';
              else if (type.includes('Water') || type.includes('Aquatics')) iconType = 'droplets';
              else if (type.includes('Industrial') || type.includes('Manufacturing')) iconType = 'factory';
              else if (type.includes('Campus')) iconType = 'graduation-cap';
              else if (type.includes('Hospital')) iconType = 'hospital';
              setFormData((prev) => ({ ...prev, type, iconType }));
            }}
            options={[
              'District Energy Network',
              'Commercial Greenhouse',
              'Industrial Process Plant',
              'Municipal Aquatics & Water',
              'University Campus Loop',
              'Regional Hospital Complex',
            ]}
          />

          <Input
            label="City / Jurisdiction"
            placeholder="e.g. Ashburn, VA"
            value={formData.city}
            onChange={(e) => handleField('city', e.target.value)}
            error={errors.city}
          />
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <Input
            label="Heat Demand (MW)"
            type="number"
            step="0.1"
            value={formData.heatDemandMW}
            onChange={(e) => handleField('heatDemandMW', e.target.value)}
            error={errors.heatDemandMW}
          />

          <Input
            label="Inlet Req (°C)"
            type="number"
            value={formData.inletC}
            onChange={(e) => handleField('inletC', e.target.value)}
            error={errors.inletC}
          />

          <Input
            label="Offtake ($/MWh)"
            type="number"
            prefix="$"
            value={formData.offtakeRatePerMWh}
            onChange={(e) => handleField('offtakeRatePerMWh', e.target.value)}
            error={errors.offtakeRatePerMWh}
          />

          <Input
            label="Continuity (%)"
            type="number"
            min={10}
            max={100}
            value={formData.continuityPct}
            onChange={(e) => handleField('continuityPct', e.target.value)}
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Input
            label="Pipeline Corridor / Easement"
            value={formData.pipeCorridor}
            onChange={(e) => handleField('pipeCorridor', e.target.value)}
            error={errors.pipeCorridor}
          />

          <Input
            label="Primary Facility Contact"
            value={formData.contactPerson}
            onChange={(e) => handleField('contactPerson', e.target.value)}
          />
        </div>

        <Input
          label="Tags (comma-separated)"
          placeholder="District loop, Continuous offtake, High delta-T"
          value={formData.tags}
          onChange={(e) => handleField('tags', e.target.value)}
        />

        <div className="flex items-center justify-end gap-3 pt-3 border-t border-border-subtle">
          <Button variant="outline" size="sm" onClick={onClose}>
            Cancel
          </Button>
          <Button
            type="submit"
            variant="primary"
            size="sm"
            isLoading={isSubmitting}
            icon={Flame}
          >
            {isEditMode ? 'Save Changes' : 'Publish Thermal Exchange'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
