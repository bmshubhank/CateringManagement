import React, { useState } from 'react';
import { CaterProProvider, useCaterPro } from './context/CaterProContext';
import Sidebar from './components/layout/Sidebar';
import Navbar from './components/layout/Navbar';
import Dashboard from './components/modules/Dashboard';
import EventsModule from './components/modules/EventsModule';
import CustomersModule from './components/modules/CustomersModule';
import MenuModule from './components/modules/MenuModule';
import OrdersModule from './components/modules/OrdersModule';
import PaymentsModule from './components/modules/PaymentsModule';
import ReportsModule from './components/modules/ReportsModule';
import SettingsModule from './components/modules/SettingsModule';
import InvoiceModal from './components/modals/InvoiceModal';
import PaymentReceiptModal from './components/modals/PaymentReceiptModal';
import PublicBookingModal from './components/modals/PublicBookingModal';
import { ConfirmDialog, ToastContainer } from './components/ui/CommonUI';


function CaterProShell() {
  const { toasts, dismissToast, confirmState, closeConfirm } = useCaterPro();

  const [activeTab, setActiveTab] = useState('dashboard');
  const [mobileOpen, setMobileOpen] = useState(false);

  const [autoOpenEventModal, setAutoOpenEventModal] = useState(false);
  const [autoOpenOrderModal, setAutoOpenOrderModal] = useState(false);
  const [autoOpenCustomerModal, setAutoOpenCustomerModal] = useState(false);

  const [invoiceOrder, setInvoiceOrder] = useState(null);
  const [receiptPayment, setReceiptPayment] = useState(null);
  const [publicBookingOpen, setPublicBookingOpen] = useState(false);

  const handleQuickCreateEvent = () => {
    setActiveTab('events');
    setAutoOpenEventModal(true);
  };

  const handleQuickCreateOrder = () => {
    setActiveTab('orders');
    setAutoOpenOrderModal(true);
  };

  const handleQuickCreateCustomer = () => {
    setActiveTab('customers');
    setAutoOpenCustomerModal(true);
  };

  return (
    <div className="min-h-screen flex bg-[#FAF8F5] text-[#1E2329] overflow-x-hidden">
      <Sidebar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
        onOpenPublicBooking={() => setPublicBookingOpen(true)}
      />

      <div className="flex-1 flex flex-col min-w-0">
        <Navbar
          activeTab={activeTab}
          onSelectTab={setActiveTab}
          onOpenMobileMenu={() => setMobileOpen(true)}
          onOpenPublicBooking={() => setPublicBookingOpen(true)}
        />

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1440px] w-full mx-auto no-print">
          {activeTab === 'dashboard' && (
            <Dashboard
              onNavigate={setActiveTab}
              onQuickCreateEvent={handleQuickCreateEvent}
              onQuickCreateOrder={handleQuickCreateOrder}
              onQuickCreateCustomer={handleQuickCreateCustomer}
              onOpenInvoice={(order) => setInvoiceOrder(order)}
            />
          )}
          {activeTab === 'events' && (
            <EventsModule
              autoOpenCreate={autoOpenEventModal}
              onClearAutoOpen={() => setAutoOpenEventModal(false)}
            />
          )}
          {activeTab === 'customers' && (
            <CustomersModule
              autoOpenCreate={autoOpenCustomerModal}
              onClearAutoOpen={() => setAutoOpenCustomerModal(false)}
            />
          )}
          {activeTab === 'menu' && <MenuModule />}
          {activeTab === 'orders' && (
            <OrdersModule
              autoOpenCreate={autoOpenOrderModal}
              onClearAutoOpen={() => setAutoOpenOrderModal(false)}
              onOpenInvoice={(order) => setInvoiceOrder(order)}
            />
          )}
          {activeTab === 'payments' && (
            <PaymentsModule
              onOpenInvoice={(order) => setInvoiceOrder(order)}
              onOpenReceipt={setReceiptPayment}
            />
          )}
          {activeTab === 'reports' && <ReportsModule />}
          {activeTab === 'settings' && <SettingsModule />}
        </main>
      </div>

      {/* Modals & Notifications */}
      <InvoiceModal order={invoiceOrder} onClose={() => setInvoiceOrder(null)} />
      <PaymentReceiptModal
        payment={receiptPayment}
        onClose={() => setReceiptPayment(null)}
      />
      <PublicBookingModal
        open={publicBookingOpen}
        onClose={() => setPublicBookingOpen(false)}
      />
      <ConfirmDialog state={confirmState} onClose={closeConfirm} />
      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}

export default function App() {
  return (
    <CaterProProvider>
      <CaterProShell />
    </CaterProProvider>
  );
}
