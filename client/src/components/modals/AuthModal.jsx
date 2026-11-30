/**
 * @module AuthModal
 * @author Developer 1 (Front-End & UX Integration Lead)
 * @description Login and Registration modal with inline per-field validation and One-Click Demo Role Switcher.
 */
import React, { useState, useEffect } from 'react';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';
import { Input } from '../ui/Input';
import { Select } from '../ui/Select';
import { useAuth, ROLE_LABELS } from '../../context/AuthContext';
import { validateAuthForm } from '../../utils/validation';
import { LogIn, UserPlus, Cpu, Factory, Wrench, AlertCircle } from 'lucide-react';
import clsx from 'clsx';

export function AuthModal() {
  const { isAuthModalOpen, closeAuthModal, login, register, loginAsDemo } = useAuth();

  const [mode, setMode] = useState('login'); // 'login' | 'register'
  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    role: 'operator',
  });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [demoLoadingRole, setDemoLoadingRole] = useState('');

  useEffect(() => {
    if (isAuthModalOpen) {
      setErrors({});
      setServerError('');
    }
  }, [isAuthModalOpen, mode]);

  const handleFieldChange = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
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
    const clientErrors = validateAuthForm(mode, form);
    if (Object.keys(clientErrors).length > 0) {
      setErrors(clientErrors);
      return;
    }

    setIsSubmitting(true);
    setServerError('');
    try {
      if (mode === 'login') {
        await login(form.email.trim(), form.password);
      } else {
        await register({
          name: form.name.trim(),
          email: form.email.trim(),
          password: form.password,
          role: form.role,
        });
      }
    } catch (err) {
      if (Array.isArray(err.errors) && err.errors.length > 0) {
        const mapped = {};
        err.errors.forEach((item) => {
          if (item.field) mapped[item.field] = item.message;
        });
        setErrors(mapped);
      }
      const isNetworkDown = err.isNetworkError || err.status === 0 || err.message?.includes('reach');
      setServerError(
        isNetworkDown
          ? 'API server is offline. Start the server with: cd server && node server.js'
          : err.message || 'Authentication failed. Please check your credentials.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDemoLogin = async (role) => {
    setDemoLoadingRole(role);
    setServerError('');
    try {
      await loginAsDemo(role);
    } catch (err) {
      const isNetworkDown = err.isNetworkError || err.status === 0 || err.message?.includes('reach');
      setServerError(
        isNetworkDown
          ? 'API server is offline. Start the server with: cd server && node server.js'
          : err.message || 'Could not sign in with demo account.'
      );
    } finally {
      setDemoLoadingRole('');
    }
  };

  return (
    <Modal
      isOpen={isAuthModalOpen}
      onClose={closeAuthModal}
      size="md"
      ariaLabel="Sign in or register for CINDER"
    >
      <div className="space-y-5">
        {/* Header & Mode Switcher */}
        <div className="flex items-center justify-between border-b border-stone-hairline pb-3">
          <div>
            <h2 className="font-editorial text-lg font-semibold text-tprimary tracking-tight">
              {mode === 'login' ? 'Sign in to CINDER' : 'Create CINDER Account'}
            </h2>
            <p className="text-xs text-tmuted mt-0.5">
              Role-based access for operators, buyers, and green technicians
            </p>
          </div>

          <div className="flex rounded-element bg-card-raised p-1 border border-border-subtle text-xs select-none">
            <button
              type="button"
              onClick={() => setMode('login')}
              className={clsx(
                'px-3 py-1 rounded-lg font-medium transition-colors',
                mode === 'login'
                  ? 'bg-card text-tprimary shadow-sm font-semibold'
                  : 'text-tmuted hover:text-tsecondary'
              )}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => setMode('register')}
              className={clsx(
                'px-3 py-1 rounded-lg font-medium transition-colors',
                mode === 'register'
                  ? 'bg-card text-tprimary shadow-sm font-semibold'
                  : 'text-tmuted hover:text-tsecondary'
              )}
            >
              Register
            </button>
          </div>
        </div>

        {/* One-Click Demo Role Switcher Bar */}
        <div className="p-3.5 rounded-[3px] bg-ash-surface border border-stone-hairline space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="micro-label text-thermal font-semibold">
              ONE-CLICK DEMO ROLE SWITCHER
            </span>
            <span className="font-mono text-[10px] text-tmuted">SEEDED ACCOUNTS</span>
          </div>

          <div className="grid grid-cols-3 gap-2">
            <button
              type="button"
              disabled={Boolean(demoLoadingRole)}
              onClick={() => handleDemoLogin('operator')}
              className="flex flex-col items-center gap-1 p-2.5 rounded-[3px] bg-card border border-stone-hairline hover:border-thermal hover:-translate-y-0.5 text-xs transition-all duration-[280ms] disabled:opacity-50"
            >
              <Cpu className="w-4 h-4 text-thermal" />
              <span className="font-semibold text-tprimary">
                {demoLoadingRole === 'operator' ? 'Signing in...' : 'Operator'}
              </span>
              <span className="text-[10px] text-tmuted font-mono">CRUD Sites/HW</span>
            </button>

            <button
              type="button"
              disabled={Boolean(demoLoadingRole)}
              onClick={() => handleDemoLogin('buyer')}
              className="flex flex-col items-center gap-1 p-2.5 rounded-[3px] bg-card border border-stone-hairline hover:border-sustainability hover:-translate-y-0.5 text-xs transition-all duration-[280ms] disabled:opacity-50"
            >
              <Factory className="w-4 h-4 text-sustainability" />
              <span className="font-semibold text-tprimary">
                {demoLoadingRole === 'buyer' ? 'Signing in...' : 'Buyer'}
              </span>
              <span className="text-[10px] text-tmuted font-mono">Bid &amp; Offtake</span>
            </button>

            <button
              type="button"
              disabled={Boolean(demoLoadingRole)}
              onClick={() => handleDemoLogin('technician')}
              className="flex flex-col items-center gap-1 p-2.5 rounded-[3px] bg-card border border-stone-hairline hover:border-thermal hover:-translate-y-0.5 text-xs transition-all duration-[280ms] disabled:opacity-50"
            >
              <Wrench className="w-4 h-4 text-sustainability" />
              <span className="font-semibold text-tprimary">
                {demoLoadingRole === 'technician' ? 'Signing in...' : 'Technician'}
              </span>
              <span className="text-[10px] text-tmuted font-mono">Apply Jobs</span>
            </button>
          </div>

          {/* Demo password hint */}
          <p className="text-[10px] text-tmuted font-mono pt-1 border-t border-stone-hairline">
            Manual login password: <span className="text-thermal">CinderDemo2026!</span>
          </p>
        </div>

        {/* Server Error Banner */}
        {serverError && (
          <div
            role="alert"
            className="p-3 rounded-element bg-rose-500/10 border border-rose-500/30 text-xs text-rose-500 flex items-center gap-2"
          >
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{serverError}</span>
          </div>
        )}

        {/* Auth Form */}
        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          {mode === 'register' && (
            <Input
              label="Full Name"
              placeholder="e.g. Jordan Vance"
              value={form.name}
              onChange={(e) => handleFieldChange('name', e.target.value)}
              error={errors.name}
            />
          )}

          <Input
            label="Work Email"
            type="email"
            placeholder="name@organization.io"
            value={form.email}
            onChange={(e) => handleFieldChange('email', e.target.value)}
            error={errors.email}
          />

          <Input
            label="Password"
            type="password"
            placeholder="Minimum 6 characters"
            value={form.password}
            onChange={(e) => handleFieldChange('password', e.target.value)}
            error={errors.password}
          />

          {mode === 'register' && (
            <Select
              label="Network Role"
              value={form.role}
              onChange={(e) => handleFieldChange('role', e.target.value)}
              options={[
                { value: 'operator', label: ROLE_LABELS.operator },
                { value: 'buyer', label: ROLE_LABELS.buyer },
                { value: 'technician', label: ROLE_LABELS.technician },
              ]}
            />
          )}

          <div className="flex items-center justify-end gap-3 pt-2 border-t border-border-subtle">
            <Button variant="outline" size="sm" onClick={closeAuthModal}>
              Cancel
            </Button>
            <Button
              type="submit"
              variant="primary"
              size="sm"
              isLoading={isSubmitting}
              icon={mode === 'login' ? LogIn : UserPlus}
            >
              {mode === 'login' ? 'Sign In' : 'Create Account'}
            </Button>
          </div>
        </form>
      </div>
    </Modal>
  );
}
