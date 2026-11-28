/**
 * @module ListEquipmentModal
 * @author Developer 1 (Front-End & UX Integration Lead)
 * @description Create or Edit circular hardware listing modal with inline validation and REST persistence.
 */
import React, { useState, useEffect } from 'react';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';
import { Input } from '../ui/Input';
import { Select } from '../ui/Select';
import { useMarketplace, CATEGORIES } from '../../context/MarketplaceContext';
import { useToast } from '../../context/ToastContext';
import { validateEquipmentForm } from '../../utils/validation';
import { PlusCircle, AlertCircle } from 'lucide-react';

const DEFAULT_FORM = {
  title: '',
  category: 'Enterprise GPUs',
  condition: 'Tested · Grade A',
  grade: 'Grade A',
  startingBid: 8500,
  unitsAvailable: 2,
  belowNewPct: 40,
  location: 'Ashburn, VA',
  distanceKm: 3.5,
  seller: 'Enterprise Decom Group',
  specs: '80GB HBM, PCIe Gen5, 350W TDP',
  illustration: 'gpu',
};

export function ListEquipmentModal({ isOpen, onClose, initialListing = null }) {
  const { addListing, updateListing } = useMarketplace();
  const { addToast } = useToast();
  const isEditMode = Boolean(initialListing);

  const [formData, setFormData] = useState(DEFAULT_FORM);
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setErrors({});
    setServerError('');
    if (initialListing) {
      setFormData({
        title: initialListing.title || '',
        category: initialListing.category || 'Enterprise GPUs',
        condition: initialListing.condition || 'Tested · Grade A',
        grade: initialListing.grade || 'Grade A',
        startingBid: initialListing.startingBid ?? initialListing.currentBid ?? 8500,
        unitsAvailable: initialListing.unitsAvailable ?? 2,
        belowNewPct: initialListing.belowNewPct ?? 40,
        location: initialListing.location || 'Ashburn, VA',
        distanceKm: initialListing.distanceKm ?? 3.5,
        seller: initialListing.seller || 'Enterprise Decom Group',
        specs: Array.isArray(initialListing.specs) ? initialListing.specs.join(', ') : '',
        illustration: initialListing.illustration || 'gpu',
      });
    } else {
      setFormData(DEFAULT_FORM);
    }
  }, [isOpen, initialListing]);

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
    const validationErrors = validateEquipmentForm(formData);
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    setIsSubmitting(true);
    setServerError('');
    try {
      const payload = {
        ...formData,
        startingBid: Number(formData.startingBid),
        unitsAvailable: Number(formData.unitsAvailable),
        belowNewPct: Number(formData.belowNewPct),
        specs: String(formData.specs || '')
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
      };

      if (isEditMode) {
        await updateListing(initialListing.id, payload);
      } else {
        await addListing(payload);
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
      setServerError(err.message || 'Failed to save hardware listing.');
      addToast(err.message || 'Failed to save listing', 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={isEditMode ? 'Edit Equipment Listing' : 'List Enterprise Equipment'}
      subtitle="Publish decommissioned GPUs, servers, or cooling infrastructure to the circular network"
      size="lg"
      ariaLabel="List Enterprise Equipment Modal"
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
          label="Equipment Title / Model"
          placeholder="e.g. NVIDIA H100 80GB SXM5 (Lot of 2)"
          value={formData.title}
          onChange={(e) => handleField('title', e.target.value)}
          error={errors.title}
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Select
            label="Hardware Category"
            value={formData.category}
            onChange={(e) => {
              const cat = e.target.value;
              let illus = 'gpu';
              if (cat === 'AI servers') illus = 'server';
              else if (cat === 'Liquid cooling rigs') illus = 'cdu';
              else if (cat === 'Power units' || cat === 'Server chassis') illus = 'server';
              setFormData((prev) => ({ ...prev, category: cat, illustration: illus }));
            }}
            options={CATEGORIES.slice(1)}
          />

          <Select
            label="Tested Condition Grade"
            value={formData.condition}
            onChange={(e) => handleField('condition', e.target.value)}
            options={[
              'Refurbished · Grade A',
              'Tested · Grade A',
              'Tested · Grade B',
            ]}
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <Input
            label="Starting Bid / Reserve (USD)"
            type="number"
            min={50}
            step={100}
            prefix="$"
            value={formData.startingBid}
            onChange={(e) => handleField('startingBid', e.target.value)}
            error={errors.startingBid}
          />

          <Input
            label="Units Available"
            type="number"
            min={1}
            max={1000}
            value={formData.unitsAvailable}
            onChange={(e) => handleField('unitsAvailable', e.target.value)}
            error={errors.unitsAvailable}
          />

          <Input
            label="Discount vs. New (%)"
            type="number"
            min={1}
            max={95}
            suffix="%"
            value={formData.belowNewPct}
            onChange={(e) => handleField('belowNewPct', e.target.value)}
            error={errors.belowNewPct}
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Input
            label="Physical Warehouse Location"
            value={formData.location}
            onChange={(e) => handleField('location', e.target.value)}
            error={errors.location}
          />

          <Input
            label="Organization / Seller Name"
            value={formData.seller}
            onChange={(e) => handleField('seller', e.target.value)}
            error={errors.seller}
          />
        </div>

        <Input
          label="Key Specifications (comma-separated)"
          placeholder="80GB HBM3, SXM5 700W, NVLink 4.0, Cold Plate Included"
          value={formData.specs}
          onChange={(e) => handleField('specs', e.target.value)}
          error={errors.specs}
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
            icon={PlusCircle}
          >
            {isEditMode ? 'Save Changes' : 'Publish Listing'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
