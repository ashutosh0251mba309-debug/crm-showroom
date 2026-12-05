import React, { useState } from 'react';
import {
  Car,
  Edit3,
  Fuel,
  Gauge,
  Minus,
  Plus,
  ShieldCheck,
  Trash2,
  UserPlus,
  Users,
} from 'lucide-react';
import { useCRM } from '../context/CRMContext';
import type { ShowroomUser, Vehicle } from '../types/crm';
import { formatINR } from '../utils/formatters';
import {
  DeleteExecutiveModal,
  EditStaffProfileModal,
  SalesExecutiveFormModal,
  VehicleFormModal,
} from './Modals';

export const VehiclesView: React.FC = () => {
  const {
    vehicles,
    leads,
    deals,
    users,
    canManageVehiclesAndUsers,
    openRecord,
    adjustVehicleStock,
    toggleUserActive,
    updateUserTarget,
  } = useCRM();

  const [tab, setTab] = useState<'catalog' | 'users'>('catalog');
  const [fuelFilter, setFuelFilter] = useState<string>('all');
  const [vehicleModal, setVehicleModal] = useState<Vehicle | null | undefined>(undefined);
  const [addExecOpen, setAddExecOpen] = useState(false);
  const [deleteExecTarget, setDeleteExecTarget] = useState<ShowroomUser | null>(null);
  const [editStaffTarget, setEditStaffTarget] = useState<ShowroomUser | null>(null);

  const filteredVehicles = vehicles.filter(
    (v) => fuelFilter === 'all' || v.fuelType === fuelFilter
  );

  return (
    <div className="space-y-5">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-[#0A2540]">Vehicles &amp; Showroom Inventory</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            {vehicles.length} Nova models · Live showroom stock &amp; ex-showroom pricing
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {canManageVehiclesAndUsers && (
            <div className="inline-flex rounded-xl bg-white border border-blue-100 p-1">
              <button
                type="button"
                onClick={() => setTab('catalog')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                  tab === 'catalog' ? 'bg-[#0B5FFF] text-white' : 'text-slate-600'
                }`}
              >
                <Car className="w-3.5 h-3.5" />
                Fleet Catalog
              </button>
              <button
                type="button"
                onClick={() => setTab('users')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                  tab === 'users' ? 'bg-[#0B5FFF] text-white' : 'text-slate-600'
                }`}
              >
                <Users className="w-3.5 h-3.5" />
                Team &amp; Targets (Admin)
              </button>
            </div>
          )}

          {tab === 'catalog' && (
            <>
              <select
                value={fuelFilter}
                onChange={(e) => setFuelFilter(e.target.value)}
                className="px-3 py-2 text-xs rounded-xl border border-blue-100 bg-white font-medium"
              >
                <option value="all">All Fuel Types</option>
                <option value="Petrol">Petrol</option>
                <option value="CNG">CNG</option>
                <option value="Diesel">Diesel</option>
                <option value="EV">EV</option>
              </select>

              {canManageVehiclesAndUsers && (
                <button
                  type="button"
                  onClick={() => setVehicleModal(null)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#0B5FFF] text-white text-xs font-semibold hover:bg-[#094ACC] cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  Add Vehicle
                </button>
              )}
            </>
          )}
          {tab === 'users' && canManageVehiclesAndUsers && (
            <button
              type="button"
              onClick={() => setAddExecOpen(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#0B5FFF] text-white text-xs font-semibold hover:bg-[#094ACC] cursor-pointer"
            >
              <UserPlus className="w-4 h-4" />
              Add Sales Executive
            </button>
          )}
        </div>
      </div>

      {tab === 'catalog' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {filteredVehicles.map((v) => {
            const modelLeads = leads.filter((l) => l.interestedModelId === v.id).length;
            const modelDeals = deals.filter(
              (d) => d.vehicleId === v.id && d.stage !== 'Closed Lost'
            ).length;

            return (
              <div
                key={v.id}
                className="bg-white rounded-2xl border border-blue-100 shadow-xs overflow-hidden flex flex-col"
              >
                <div className="relative h-48 bg-[#F4F8FF] overflow-hidden">
                  <img
                    src={v.imageUrl}
                    alt={v.name}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute top-3 left-3 px-2.5 py-1 rounded-lg bg-[#0A2540]/85 text-white text-[11px] font-semibold">
                    {v.bodyType}
                  </div>
                  <div
                    className={`absolute top-3 right-3 px-2.5 py-1 rounded-lg text-[11px] font-semibold font-mono-num ${
                      v.stock <= 2
                        ? 'bg-amber-50 text-amber-800 border border-amber-200'
                        : 'bg-white/95 text-[#0A2540] border border-blue-100'
                    }`}
                  >
                    Stock: {v.stock}
                  </div>
                </div>

                <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <button
                          type="button"
                          onClick={() => openRecord('vehicle', v.id)}
                          className="text-base font-bold text-[#0A2540] hover:text-[#0B5FFF] text-left cursor-pointer"
                        >
                          {v.name}
                        </button>
                        <div className="text-xs text-slate-500">{v.variant}</div>
                      </div>
                      {canManageVehiclesAndUsers && (
                        <button
                          type="button"
                          onClick={() => setVehicleModal(v)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-[#0B5FFF] hover:bg-[#E8F1FF] cursor-pointer"
                          title="Edit vehicle"
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>
                      )}
                    </div>

                    <div className="mt-3 text-lg font-bold text-[#0B5FFF] font-mono-num">
                      {formatINR(v.exShowroomPrice)}
                      <span className="text-[11px] font-normal text-slate-500 ml-1.5">
                        Ex-showroom
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-2 mt-3 pt-3 border-t border-slate-100 text-xs text-slate-600">
                      <div className="flex items-center gap-1.5">
                        <Fuel className="w-3.5 h-3.5 text-[#0B5FFF]" />
                        <span>
                          {v.fuelType} · {v.transmission}
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <Gauge className="w-3.5 h-3.5 text-[#0B5FFF]" />
                        <span>{v.mileageOrRange}</span>
                      </div>
                    </div>
                  </div>

                  <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
                    <div className="text-slate-500">
                      <span className="font-semibold text-[#0A2540] font-mono-num">
                        {modelLeads}
                      </span>{' '}
                      leads ·{' '}
                      <span className="font-semibold text-[#0A2540] font-mono-num">
                        {modelDeals}
                      </span>{' '}
                      deals
                    </div>

                    {canManageVehiclesAndUsers ? (
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => adjustVehicleStock(v.id, -1)}
                          className="w-7 h-7 rounded-lg border border-blue-200 flex items-center justify-center text-[#0A2540] hover:bg-[#E8F1FF] cursor-pointer"
                          title="Decrease stock"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <span className="font-mono-num font-semibold w-6 text-center">
                          {v.stock}
                        </span>
                        <button
                          type="button"
                          onClick={() => adjustVehicleStock(v.id, 1)}
                          className="w-7 h-7 rounded-lg border border-blue-200 flex items-center justify-center text-[#0A2540] hover:bg-[#E8F1FF] cursor-pointer"
                          title="Increase stock"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => openRecord('vehicle', v.id)}
                        className="text-xs font-semibold text-[#0B5FFF] hover:underline cursor-pointer"
                      >
                        Specs &amp; Pipeline
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        /* Admin Team & Target Management */
        <div className="bg-white rounded-2xl border border-blue-100 shadow-xs overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100 flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-[#0B5FFF]" />
            <h2 className="text-sm font-semibold text-[#0A2540]">
              Showroom Team &amp; Monthly Unit Targets
            </h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#F4F8FF] border-b border-blue-100 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  <th className="px-4 py-3">User</th>
                  <th className="px-4 py-3">Role</th>
                  <th className="px-4 py-3">Contact</th>
                  <th className="px-4 py-3">Monthly Unit Target</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {users.map((u) => (
                  <tr key={u.id}>
                    <td className="px-4 py-3 font-semibold text-[#0A2540]">{u.name}</td>
                    <td className="px-4 py-3 text-slate-600">{u.role}</td>
                    <td className="px-4 py-3">
                      <div className="font-mono-num">{u.phone}</div>
                      <div className="text-[11px] text-slate-500">{u.email}</div>
                    </td>
                    <td className="px-4 py-3">
                      <input
                        type="number"
                        min={0}
                        max={100}
                        value={u.monthlyTarget}
                        onChange={(e) =>
                          updateUserTarget(u.id, Math.max(0, Number(e.target.value) || 0))
                        }
                        className="w-20 px-2.5 py-1.5 rounded-lg border border-slate-200 font-mono-num text-xs"
                      />
                    </td>
                    <td className="px-4 py-3">
                      <button
                        type="button"
                        onClick={() => toggleUserActive(u.id)}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold cursor-pointer ${
                          u.active
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            : 'bg-slate-100 text-slate-600 border border-slate-200'
                        }`}
                      >
                        {u.active ? 'Active' : 'Inactive'}
                      </button>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => setEditStaffTarget(u)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[#0B5FFF] hover:bg-[#E8F1FF] border border-blue-200 text-[11px] font-semibold cursor-pointer"
                        >
                          <Edit3 className="w-3 h-3" />
                          Edit Name
                        </button>
                        {u.role === 'Sales Executive' && (
                          <button
                            type="button"
                            onClick={() => setDeleteExecTarget(u)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-red-600 hover:bg-red-50 border border-red-200 text-[11px] font-semibold cursor-pointer"
                          >
                            <Trash2 className="w-3 h-3" />
                            Delete
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {vehicleModal !== undefined && (
        <VehicleFormModal
          initialVehicle={vehicleModal ?? undefined}
          onClose={() => setVehicleModal(undefined)}
        />
      )}
      {addExecOpen && <SalesExecutiveFormModal onClose={() => setAddExecOpen(false)} />}
      {deleteExecTarget && (
        <DeleteExecutiveModal
          executive={deleteExecTarget}
          onClose={() => setDeleteExecTarget(null)}
        />
      )}
      {editStaffTarget && (
        <EditStaffProfileModal
          staff={editStaffTarget}
          onClose={() => setEditStaffTarget(null)}
        />
      )}
    </div>
  );
};
