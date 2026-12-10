import React, { useState, useMemo } from 'react';
import { Plus, Search, UtensilsCrossed, Edit2, Trash2, Check, Ban, Image as ImageIcon } from 'lucide-react';
import { useCaterPro } from '../../context/CaterProContext';
import { formatCurrency } from '../../utils/formatters';
import { Modal, StatusBadge, EmptyState } from '../ui/CommonUI';

const MEAL_TYPES = ['Breakfast', 'Lunch', 'Evening Snacks', 'Dinner', 'Desserts', 'Beverages'];

const EMPTY_MENU = {
  name: '',
  mealType: 'Breakfast',
  foodType: 'Vegetarian',
  pricePerPerson: '',
  available: true,
  description: '',
  imageUrl: '',
};

function MenuImage({ src, name }) {
  const [failed, setFailed] = useState(false);
  if (!src || failed) {
    return (
      <div className="h-36 bg-gradient-to-br from-emerald-50 to-[#FAF8F5] flex items-center justify-center text-emerald-700">
        <div className="text-center">
          <ImageIcon className="w-8 h-8 mx-auto opacity-70" />
          <p className="text-[11px] font-semibold mt-1">{name}</p>
        </div>
      </div>
    );
  }
  return (
    <img
      src={src}
      alt={name}
      className="h-36 w-full object-cover"
      onError={() => setFailed(true)}
    />
  );
}

export default function MenuModule() {
  const { menuItems, settings, addMenuItem, updateMenuItem, deleteMenuItem, requestConfirm } =
    useCaterPro();

  const [mealFilter, setMealFilter] = useState('All Dishes');
  const [search, setSearch] = useState('');
  const [dietFilter, setDietFilter] = useState('All');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_MENU);
  const [errors, setErrors] = useState({});

  const openCreateModal = () => {
    setEditingId(null);
    setForm(EMPTY_MENU);
    setErrors({});
    setModalOpen(true);
  };

  const openEditModal = (item) => {
    setEditingId(item.id);
    setForm({
      name: item.name,
      mealType: item.mealType || item.category || 'Lunch',
      foodType: item.foodType || (item.isVeg === false ? 'Non-Vegetarian' : 'Vegetarian'),
      pricePerPerson: String(item.pricePerPerson),
      available: Boolean(item.available),
      description: item.description || '',
      imageUrl: item.imageUrl || '',
    });
    setErrors({});
    setModalOpen(true);
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return menuItems.filter((item) => {
      const matchesMeal = mealFilter === 'All Dishes' || (item.mealType || item.category) === mealFilter;
      const matchesDiet =
        dietFilter === 'All' ||
        (dietFilter === 'Vegetarian' && item.isVeg !== false) ||
        (dietFilter === 'Non-Vegetarian' && item.isVeg === false);
      return matchesMeal && matchesDiet && (!q || item.name.toLowerCase().includes(q));
    });
  }, [menuItems, mealFilter, dietFilter, search]);

  const validate = () => {
    const e = {};
    if (!form.name.trim()) e.name = 'Dish name is required';
    if (!form.pricePerPerson || !Number.isFinite(Number(form.pricePerPerson)) || Number(form.pricePerPerson) <= 0)
      e.pricePerPerson = 'Enter a valid per-person price';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSave = (ev) => {
    ev.preventDefault();
    if (!validate()) return;
    const data = {
      ...form,
      category: form.mealType,
      isVeg: form.foodType === 'Vegetarian',
      pricePerPerson: Number(form.pricePerPerson),
      imageUrl: form.imageUrl.trim(),
    };
    if (editingId) {
      updateMenuItem(editingId, data);
    } else {
      addMenuItem(data);
    }
    setModalOpen(false);
  };

  const handleDelete = (item) => {
    requestConfirm({
      title: 'Delete Menu Item?',
      message: `Remove "${item.name}" from the catering menu? Existing orders keep their saved line items.`,
      onConfirm: () => deleteMenuItem(item.id),
    });
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="bg-white rounded-2xl border border-[#E8E4DC] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-lg font-bold text-[#1E2329]">Catering Menu Management</h2>
          <p className="text-xs text-[#5A6577] mt-0.5">
            Organize vegetarian and non-vegetarian dishes by meal with per-serving pricing
          </p>
        </div>
        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs sm:text-sm font-semibold shadow-sm transition-colors"
        >
          <Plus className="w-4 h-4" />
          Add Food Item
        </button>
      </div>

      {/* Meal and food type filters */}
      <div className="bg-white rounded-2xl border border-[#E8E4DC] p-4 space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          {['All Dishes', ...MEAL_TYPES].map((meal) => {
            const count = menuItems.filter(
              (item) => meal === 'All Dishes' || (item.mealType || item.category) === meal
            ).length;
            const active = mealFilter === meal;
            return (
              <button
                key={meal}
                type="button"
                onClick={() => setMealFilter(meal)}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-all ${
                  active
                    ? 'bg-emerald-600 text-white shadow-xs'
                    : 'bg-[#FAF8F5] text-[#5A6577] border border-[#E8E4DC] hover:text-[#1E2329]'
                }`}
              >
                {meal}{' '}
                <span className={active ? 'text-emerald-100' : 'text-[#8B95A5]'}>({count})</span>
              </button>
            );
          })}
        </div>

        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[#8B95A5] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search dishes by name or ingredients..."
              className="w-full pl-9 pr-4 py-2 text-sm bg-[#FAF8F5] border border-[#E8E4DC] rounded-xl focus:outline-none focus:border-emerald-500"
            />
          </div>
          <div className="flex flex-wrap gap-1.5">
            {['All', 'Vegetarian', 'Non-Vegetarian'].map((type) => (
              <button
                key={type}
                type="button"
                onClick={() => setDietFilter(type)}
                className={`px-3 py-2 rounded-xl text-xs font-semibold transition-colors ${
                  dietFilter === type
                    ? 'bg-emerald-600 text-white'
                    : 'bg-[#FAF8F5] text-[#5A6577] border border-[#E8E4DC] hover:text-[#1E2329]'
                }`}
              >
                {type === 'All' ? 'All Types' : type}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Menu Grid */}
      {filtered.length === 0 ? (
        <EmptyState
          icon={UtensilsCrossed}
          title="No dishes found"
          description="Try a different category or add a new signature dish to your menu."
          action={
            <button
              type="button"
              onClick={openCreateModal}
              className="px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-semibold"
            >
              Add Food Item
            </button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filtered.map((item) => (
            <div
              key={item.id}
              className={`bg-white rounded-2xl border p-5 transition-all flex flex-col justify-between ${
                item.available
                  ? 'border-[#E8E4DC] hover:border-emerald-300 hover:shadow-md'
                  : 'border-[#E8E4DC] opacity-75 bg-[#FAF8F5]/60'
              }`}
            >
              <div className="-mx-5 -mt-5 mb-4 rounded-t-2xl overflow-hidden">
                <MenuImage key={item.imageUrl || item.id} src={item.imageUrl} name={item.name} />
              </div>
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2">
                    {/* Indian Veg/Non-Veg Square Symbol */}
                    <span
                      title={item.isVeg ? 'Vegetarian' : 'Non-Vegetarian'}
                      className={`w-4 h-4 rounded-sm border flex items-center justify-center shrink-0 ${
                        item.isVeg ? 'border-emerald-600' : 'border-rose-600'
                      }`}
                    >
                      <span
                        className={`w-2 h-2 rounded-full ${
                          item.isVeg ? 'bg-emerald-600' : 'bg-rose-600'
                        }`}
                      />
                    </span>
                    <span className={`text-[11px] font-bold ${item.isVeg ? 'text-emerald-700' : 'text-rose-700'}`}>
                      {item.isVeg ? 'Vegetarian' : 'Non-Veg'}
                    </span>
                    <span className="px-2 py-0.5 rounded-md bg-[#FAF8F5] border border-[#E8E4DC] text-[11px] font-bold text-[#5A6577]">
                      {item.mealType || item.category}
                    </span>
                  </div>
                  <StatusBadge status={item.available ? 'Available' : 'Unavailable'} />
                </div>

                <h3 className="font-display text-base font-bold text-[#1E2329] mt-3">
                  {item.name}
                </h3>
                <p className="text-xs text-[#5A6577] mt-1 leading-relaxed line-clamp-2">
                  {item.description || 'Prepared fresh on-site by our master catering chefs.'}
                </p>
              </div>

              <div className="mt-4 pt-3.5 border-t border-[#F5F2EC] flex items-center justify-between">
                <div>
                  <span className="font-display text-lg font-extrabold text-emerald-700">
                    {formatCurrency(item.pricePerPerson, settings.currency)}
                  </span>
                  <span className="text-xs text-[#8B95A5] font-medium"> / guest</span>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => updateMenuItem(item.id, { available: !item.available })}
                    className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
                      item.available
                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100'
                        : 'bg-white text-[#5A6577] border-[#E8E4DC] hover:bg-[#FAF8F5]'
                    }`}
                    title={item.available ? 'Mark unavailable' : 'Mark available'}
                  >
                    {item.available ? (
                      <>
                        <Check className="w-3.5 h-3.5" /> Active
                      </>
                    ) : (
                      <>
                        <Ban className="w-3.5 h-3.5" /> Off
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => openEditModal(item)}
                    className="p-1.5 rounded-lg text-[#5A6577] hover:text-orange-600 hover:bg-orange-50"
                    title="Edit item"
                  >
                    <Edit2 className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(item)}
                    className="p-1.5 rounded-lg text-[#5A6577] hover:text-rose-600 hover:bg-rose-50"
                    title="Delete item"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Add / Edit Food Item Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingId ? 'Edit Menu Dish' : 'Add New Menu Dish'}
        subtitle="Configure dish category, per-person serving price, and availability"
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label htmlFor="menu-dish-name" className="block text-xs font-semibold text-[#5A6577] mb-1">
                Dish Name *
              </label>
              <input
                id="menu-dish-name"
                type="text"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="e.g. Kashmiri Dum Aloo"
                className="w-full px-3.5 py-2 text-sm rounded-xl border border-[#E8E4DC] focus:outline-none focus:border-emerald-500"
              />
              {errors.name && <p className="text-xs text-rose-600 mt-1">{errors.name}</p>}
            </div>

            <div>
              <label htmlFor="menu-meal-type" className="block text-xs font-semibold text-[#5A6577] mb-1">
                Meal Type *
              </label>
              <select
                id="menu-meal-type"
                value={form.mealType}
                onChange={(e) => setForm({ ...form, mealType: e.target.value })}
                className="w-full px-3.5 py-2 text-sm rounded-xl border border-[#E8E4DC] bg-white focus:outline-none focus:border-emerald-500"
              >
                {MEAL_TYPES.map((meal) => (
                  <option key={meal}>{meal}</option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="menu-food-type" className="block text-xs font-semibold text-[#5A6577] mb-1">Food Type *</label>
              <select
                id="menu-food-type"
                value={form.foodType}
                onChange={(e) => setForm({ ...form, foodType: e.target.value })}
                className="w-full px-3.5 py-2 text-sm rounded-xl border border-[#E8E4DC] bg-white focus:outline-none focus:border-emerald-500"
              >
                <option>Vegetarian</option>
                <option>Non-Vegetarian</option>
              </select>
            </div>

            <div>
              <label htmlFor="menu-price-per-person" className="block text-xs font-semibold text-[#5A6577] mb-1">
                Price Per Person / Serving ({settings.currency}) *
              </label>
              <input
                id="menu-price-per-person"
                type="number"
                min="1"
                value={form.pricePerPerson}
                onChange={(e) => setForm({ ...form, pricePerPerson: e.target.value })}
                placeholder="e.g. 220"
                className="w-full px-3.5 py-2 text-sm rounded-xl border border-[#E8E4DC] focus:outline-none focus:border-emerald-500"
              />
              {errors.pricePerPerson && (
                <p className="text-xs text-rose-600 mt-1">{errors.pricePerPerson}</p>
              )}
            </div>

            <div className="flex items-center gap-6 sm:col-span-2 py-1">
              <label htmlFor="menu-available" className="inline-flex items-center gap-2 cursor-pointer text-sm font-medium text-[#1E2329]">
                <input
                  id="menu-available"
                  type="checkbox"
                  checked={form.available}
                  onChange={(e) => setForm({ ...form, available: e.target.checked })}
                  className="w-4 h-4 accent-emerald-600 rounded"
                />
                Currently Available
              </label>
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="menu-image-url" className="block text-xs font-semibold text-[#5A6577] mb-1">Food Image URL (optional)</label>
              <input
                id="menu-image-url"
                type="url"
                value={form.imageUrl}
                onChange={(e) => setForm({ ...form, imageUrl: e.target.value })}
                placeholder="https://example.com/dish.jpg"
                className="w-full px-3.5 py-2 text-sm rounded-xl border border-[#E8E4DC] focus:outline-none focus:border-emerald-500"
              />
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="menu-description" className="block text-xs font-semibold text-[#5A6577] mb-1">
                Description
              </label>
              <textarea
                id="menu-description"
                rows={2}
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                placeholder="Short culinary description for menus and quotes..."
                className="w-full px-3.5 py-2 text-sm rounded-xl border border-[#E8E4DC] focus:outline-none focus:border-emerald-500"
              />
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-3 border-t border-[#E8E4DC]">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="px-4 py-2 text-sm font-semibold rounded-xl border border-[#E8E4DC] text-[#5A6577] hover:bg-[#FAF8F5]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 text-sm font-semibold rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm"
            >
              {editingId ? 'Save Dish' : 'Add to Menu'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
