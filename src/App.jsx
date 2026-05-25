import React, { useState, useEffect } from 'react';

// MOCK VERİLER (Veritabanı Simülasyonu)
const INITIAL_LOCATIONS = [
    { id: 1, code: 'IST', city: 'İstanbul', name: 'Atatürk Heliport' },
    { id: 2, code: 'BOD', city: 'Bodrum', name: 'Milas Marina Pad' },
    { id: 3, code: 'ANT', city: 'Antalya', name: 'Antalya VIP Port' }
];

const HELICOPTERS = [
    { id: 1, model: 'Airbus H125', capacity: 4, registration: 'TC-H001' },
    { id: 2, model: 'Bell 429', capacity: 6, registration: 'TC-H002' }
];

const INITIAL_FLIGHTS = [
    { id: 1, helicopterId: 1, fromLocationId: 1, toLocationId: 2, date: '2026-05-15', time: '09:00', price: 16000, status: 'Scheduled' },
    { id: 2, helicopterId: 2, fromLocationId: 1, toLocationId: 2, date: '2026-05-16', time: '14:00', price: 17000, status: 'Scheduled' },
    { id: 3, helicopterId: 1, fromLocationId: 2, toLocationId: 3, date: '2026-05-17', time: '11:00', price: 12500, status: 'Scheduled' }
];

const INITIAL_USERS = {
    'ayse@gmail.com': { id: 1, name: 'Ayşe Yılmaz', role: 'Customer', pass: '1234' },
    'admin@gmail.com': { id: 2, name: 'Sistem Yöneticisi', role: 'Admin', pass: '5678' }
};

const INITIAL_BOOKINGS = [
    {
        bookingId: 1, userId: 1, userFullName: 'Ayşe Yılmaz', flightId: 1, totalPrice: 32000, bookingStatus: 'Paid', method: 'Credit Card', txn: 'TXN20260001',
        seats: [
            { seatNo: 1, name: 'Ayşe Yılmaz', weight: 82, gender: 'Female' },
            { seatNo: 2, name: 'Ahmet Yılmaz', weight: 60, gender: 'Male' }
        ]
    }
];

export default function AeroReserve() {
    // --- STATE TANIMLAMALARI ---
    const [users, setUsers] = useState(INITIAL_USERS);
    const [flights] = useState(INITIAL_FLIGHTS);
    const [bookings, setBookings] = useState(INITIAL_BOOKINGS);

    const [currentUser, setCurrentUser] = useState(null);
    const [authTab, setAuthTab] = useState('login'); // 'login' veya 'register'
    const [currentPage, setCurrentPage] = useState('search-page'); // 'search-page', 'bookings-page', 'admin-page'

    // Form States
    const [loginEmail, setLoginEmail] = useState('');
    const [loginPassword, setLoginPassword] = useState('');

    const [regName, setRegName] = useState('');
    const [regEmail, setRegEmail] = useState('');
    const [regPhone, setRegPhone] = useState('');
    const [regPassword, setRegPassword] = useState('');

    // Search States
    const [searchFrom, setSearchFrom] = useState('1');
    const [searchTo, setSearchTo] = useState('2');
    const [searchDate, setSearchDate] = useState('2026-05-15');
    const [filteredFlights, setFilteredFlights] = useState([]);
    const [hasSearched, setHasSearched] = useState(false);

    // Modal States
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [selectedFlight, setSelectedFlight] = useState(null);
    const [modalStep, setModalStep] = useState(1);
    const [currentPaxCount, setCurrentPaxCount] = useState(1);
    const [passengerDetails, setPassengerDetails] = useState([]);
    const [paymentMethod, setPaymentMethod] = useState('Credit Card');
    const [generatedTxn, setGeneratedTxn] = useState('');

    // --- ACTIONS & HANDLERS ---
    const handleLogin = () => {
        if (!loginEmail.trim() || !loginPassword) {
            alert('Lütfen e-posta ve şifre alanlarını doldurun!');
            return;
        }
        const user = users[loginEmail.trim()];
        if (user && user.pass === loginPassword) {
            setCurrentUser(user);
            if (user.role === 'Admin') {
                setCurrentPage('admin-page');
            } else {
                setCurrentPage('search-page');
            }
            setLoginEmail('');
            setLoginPassword('');
        } else {
            alert('Hatalı e-posta adresi veya şifre!');
        }
    };

    const handleRegister = () => {
        if (!regName || !regEmail.trim() || !regPhone || !regPassword) {
            alert('Lütfen tüm kayıt alanlarını eksiksiz doldurun!');
            return;
        }
        if (users[regEmail.trim()]) {
            alert('Bu e-posta adresiyle zaten kayıtlı bir hesap var!');
            return;
        }

        setUsers(prev => ({
            ...prev,
            [regEmail.trim()]: {
                id: Object.keys(prev).length + 1,
                name: regName,
                role: 'Customer',
                pass: regPassword
            }
        }));

        alert('Hesabınız başarıyla oluşturuldu! Şimdi Giriş Yap sekmesinden giriş yapabilirsiniz.');
        setLoginEmail(regEmail);
        setRegName(''); setRegEmail(''); setRegPhone(''); setRegPassword('');
        setAuthTab('login');
    };

    const handleLogout = () => {
        setCurrentUser(null);
        setFilteredFlights([]);
        setHasSearched(false);
    };

    const executeSearch = () => {
        const fId = parseInt(searchFrom);
        const tId = parseInt(searchTo);
        if (fId === tId) {
            alert("Kalkış ve varış noktaları aynı olamaz!");
            return;
        }
        const filtered = flights.filter(f => f.fromLocationId === fId && f.toLocationId === tId && f.date === searchDate);
        setFilteredFlights(filtered);
        setHasSearched(true);
    };

    // Rezervasyon Modalı Açılış Hazırlığı
    const openBookingModal = (flight) => {
        setSelectedFlight(flight);
        setCurrentPaxCount(1);
        setModalStep(1);

        // Oturumu açık olan kullanıcının adını ilk yolcuya otomatik ata
        setPassengerDetails([{ name: currentUser?.name || '', weight: '70', gender: 'Female' }]);
        setIsModalOpen(true);
    };

    const updatePaxCount = (change) => {
        const h = HELICOPTERS.find(heli => heli.id === selectedFlight.helicopterId);
        const reservedSeats = bookings
            .filter(b => b.flightId === selectedFlight.id && b.bookingStatus !== 'Cancelled')
            .reduce((sum, b) => sum + b.seats.length, 0);
        const maxFree = h.capacity - reservedSeats;

        let newVal = currentPaxCount + change;
        if (newVal < 1) newVal = 1;
        if (newVal > maxFree) {
            alert(`Bu uçuşta sadece ${maxFree} kişilik boş yer kalmıştır!`);
            return;
        }

        setCurrentPaxCount(newVal);

        // Yolcu sayısı değiştikçe array'i genişlet veya daralt
        setPassengerDetails(prev => {
            const updated = [...prev];
            if (change > 0) {
                for (let i = 0; i < change; i++) {
                    updated.push({ name: '', weight: '70', gender: 'Male' });
                }
            } else {
                updated.splice(newVal);
            }
            return updated;
        });
    };

    const handlePassengerChange = (index, field, value) => {
        setPassengerDetails(prev => {
            const updated = [...prev];
            updated[index][field] = value;
            return updated;
        });
    };

    const goToPaymentStep = () => {
        for (let p of passengerDetails) {
            if (!p.name.trim() || !p.weight) {
                alert("Lütfen yolcu isim ve kilo (denge hesabı için) alanlarını boş bırakmayın!");
                return;
            }
        }
        setGeneratedTxn('TXN' + Math.floor(10000000 + Math.random() * 90000000));
        setModalStep(2);
    };

    const completeBookingTransaction = () => {
        // Rezerve edilmiş koltukları bulup yeni koltuk numaralarını hesaplama simülasyonu
        const occupiedSeats = [];
        bookings
            .filter(b => b.flightId === selectedFlight.id && b.bookingStatus !== 'Cancelled')
            .forEach(b => b.seats.forEach(s => occupiedSeats.push(s.seatNo)));

        let seatPointer = 1;
        const finalSeatsData = passengerDetails.map(p => {
            while (occupiedSeats.includes(seatPointer)) {
                seatPointer++;
            }
            const seatNo = seatPointer;
            seatPointer++;
            return {
                seatNo,
                name: p.name,
                weight: parseFloat(p.weight),
                gender: p.gender
            };
        });

        const newBooking = {
            bookingId: bookings.length + 1,
            userId: currentUser.id,
            userFullName: currentUser.name,
            flightId: selectedFlight.id,
            totalPrice: selectedFlight.price * currentPaxCount,
            bookingStatus: 'Paid',
            method: paymentMethod,
            txn: generatedTxn,
            seats: finalSeatsData
        };

        setBookings(prev => [...prev, newBooking]);
        alert('Ödeme Başarılı!');
        setIsModalOpen(false);

        // Aramayı tetikleyerek kalan boş koltuk sayısını ekranda anlık güncelle
        setTimeout(() => executeSearch(), 50);
    };

    const cancelBooking = (bId) => {
        if (window.confirm("Bu rezervasyonu ve koltuk haklarınızı iptal etmek istediğinize emin misiniz?")) {
            setBookings(prev => prev.map(b => b.bookingId === bId ? { ...b, bookingStatus: 'Cancelled' } : b));
        }
    };

    // Admin Dashboard Hesaplamaları
    const activeBookings = bookings.filter(b => b.bookingStatus === 'Paid');
    const totalRevenue = activeBookings.reduce((sum, b) => sum + b.totalPrice, 0);
    const totalSeatsSold = activeBookings.reduce((sum, b) => sum + b.seats.length, 0);

    return (
        <div style={{
            backgroundColor: '#0B132B',
            backgroundImage: 'radial-gradient(circle at 50% 10%, #1c2e4a 0%, #0b132b 70%)',
            color: '#F4F6F9',
            minHeight: '100vh',
            fontFamily: "'Segoe UI', Tahoma, Geneva, Verdana, sans-serif",
            margin: 0,
            padding: 0,
            boxSizing: 'border-box'
        }}>
            {/* CSS Değişkenleri ve Global Reset Emülasyonu */}
            <style>{`
        :root {
          --cyan-accent: #5BC0BE; --cyan-glow: #6FFFE9; --gold: #E8B86D;
          --text-muted: #9EAAB6; --card-bg: rgba(28, 37, 65, 0.65);
          --border-color: rgba(91, 192, 190, 0.2); --success: #38B000;
          --danger: #D90429; --warning: #F5A623; --sky-light: #3A506B;
        }
        .react-form-control {
          background: #0B132B; border: 1px solid rgba(91, 192, 190, 0.2);
          color: #F4F6F9; padding: 0.8rem 1rem; border-radius: 6px;
          font-size: 15px; outline: none; width: 100%; transition: all 0.3s;
        }
        .react-form-control:focus { border-color: #6FFFE9; box-shadow: 0 0 8px rgba(111, 255, 233, 0.2); }
        .react-btn-primary {
          background: linear-gradient(135deg, #5BC0BE, #4ea8a6); color: #0B132B;
          border: none; padding: 0.8rem 1.5rem; font-size: 15px; font-weight: 700;
          border-radius: 6px; cursor: pointer; transition: all 0.3s; width: 100%;
        }
        .react-btn-primary:hover { transform: translateY(-2px); box-shadow: 0 5px 15px rgba(91, 192, 190, 0.4); }
        .react-btn-primary:disabled { background: #3A506B; color: #9EAAB6; cursor: not-allowed; transform: none; box-shadow: none; }
      `}</style>

            {/* --- 1. GİRİŞ & KAYIT EKRANI (AUTH) --- */}
            {!currentUser && (
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '100vh', padding: '1rem' }}>
                    <div style={{ background: 'rgba(28, 37, 65, 0.65)', border: '1px solid rgba(91, 192, 190, 0.2)', borderRadius: '12px', padding: '2.5rem', width: '100%', maxWidth: '440px', backdropFilter: 'blur(10px)', boxShadow: '0 10px 30px rgba(0,0,0,0.5)', textAlign: 'center' }}>
                        <div style={{ fontSize: '24px', fontWeight: 700, color: '#6FFFE9', marginBottom: '1rem', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '10px' }}>
                            🚁 AERO-RESERVE
                        </div>

                        <div style={{ display: 'flex', borderBottom: '2px solid rgba(91, 192, 190, 0.2)', marginBottom: '1.5rem' }}>
                            <button style={{ flex: 1, background: 'transparent', border: 'none', color: authTab === 'login' ? '#6FFFE9' : '#9EAAB6', borderBottom: authTab === 'login' ? '2px solid #6FFFE9' : 'none', padding: '0.75rem', fontSize: '15px', fontWeight: 600, cursor: 'pointer', transition: 'all 0.3s', marginBottom: authTab === 'login' ? '-2px' : '0' }} onClick={() => setAuthTab('login')}>Giriş Yap</button>
                            <button style={{ flex: 1, background: 'transparent', border: 'none', color: authTab === 'register' ? '#6FFFE9' : '#9EAAB6', borderBottom: authTab === 'register' ? '2px solid #6FFFE9' : 'none', padding: '0.75rem', fontSize: '15px', fontWeight: 600, cursor: 'pointer', transition: 'all 0.3s', marginBottom: authTab === 'register' ? '-2px' : '0' }} onClick={() => setAuthTab('register')}>Kayıt Ol</button>
                        </div>

                        {/* Giriş Formu */}
                        {authTab === 'login' && (
                            <div>
                                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', textAlign: 'left', marginBottom: '1rem' }}>
                                    <label style={{ fontSize: '12px', color: '#9EAAB6', textTransform: 'uppercase', letterSpacing: '0.5px' }}>E-Posta Adresi</label>
                                    <input type="email" className="react-form-control" placeholder="E-posta adresinizi girin" value={loginEmail} onChange={(e) => setLoginEmail(e.target.value)} />
                                </div>
                                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', textAlign: 'left', marginBottom: '1rem' }}>
                                    <label style={{ fontSize: '12px', color: '#9EAAB6', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Şifre</label>
                                    <input type="password" className="react-form-control" placeholder="••••" value={loginPassword} onChange={(e) => setLoginPassword(e.target.value)} />
                                </div>
                                <button className="react-btn-primary" style={{ marginTop: '1rem' }} onClick={handleLogin}>Sisteme Giriş Yap</button>
                            </div>
                        )}

                        {/* Kayıt Formu */}
                        {authTab === 'register' && (
                            <div>
                                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', textAlign: 'left', marginBottom: '1rem' }}>
                                    <label style={{ fontSize: '12px', color: '#9EAAB6', textTransform: 'uppercase' }}>Ad Soyad</label>
                                    <input type="text" className="react-form-control" placeholder="Adınızı ve soyadınızı girin" value={regName} onChange={(e) => setRegName(e.target.value)} />
                                </div>
                                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', textAlign: 'left', marginBottom: '1rem' }}>
                                    <label style={{ fontSize: '12px', color: '#9EAAB6', textTransform: 'uppercase' }}>E-Posta Adresi</label>
                                    <input type="email" className="react-form-control" placeholder="E-posta adresiniz" value={regEmail} onChange={(e) => setRegEmail(e.target.value)} />
                                </div>
                                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', textAlign: 'left', marginBottom: '1rem' }}>
                                    <label style={{ fontSize: '12px', color: '#9EAAB6', textTransform: 'uppercase' }}>Telefon Numarası</label>
                                    <input type="tel" className="react-form-control" placeholder="5XXXXXXXXX" value={regPhone} onChange={(e) => setRegPhone(e.target.value)} />
                                </div>
                                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', textAlign: 'left', marginBottom: '1rem' }}>
                                    <label style={{ fontSize: '12px', color: '#9EAAB6', textTransform: 'uppercase' }}>Şifre</label>
                                    <input type="password" className="react-form-control" placeholder="Güvenli bir şifre girin" value={regPassword} onChange={(e) => setRegPassword(e.target.value)} />
                                </div>
                                <div style={{ fontSize: '12px', color: '#5BC0BE', textAlign: 'left', marginTop: '-10px', marginBottom: '15px', lineHeight: 1.4 }}>
                                    ✨ Yeni kayıtlar SQL tablonuzdaki (RoleID: 2) rolüyle otomatik açılır.
                                </div>
                                <button className="react-btn-primary" onClick={handleRegister}>Hesap Oluştur ve Kaydet</button>
                            </div>
                        )}
                    </div>
                </div>
            )}

            {/* --- 2. ANA UYGULAMA PANEL YAPISI (NAVBAR & LAYOUT) --- */}
            {currentUser && (
                <div>
                    <nav style={{ background: 'rgba(11, 19, 43, 0.85)', backdropFilter: 'blur(12px)', borderBottom: '1px solid rgba(91, 192, 190, 0.2)', padding: '0 2rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between', height: '70px', position: 'sticky', top: 0, zIndex: 100 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', fontSize: '20px', fontWeight: 700, color: '#6FFFE9' }}>
                            🚁 AERO-RESERVE
                        </div>
                        <div style={{ display: 'flex', gap: '8px' }}>
                            {currentUser.role !== 'Admin' && (
                                <>
                                    <button style={{ background: currentPage === 'search-page' ? '#5BC0BE' : 'transparent', border: 'none', color: currentPage === 'search-page' ? '#0B132B' : '#9EAAB6', padding: '0.6rem 1.2rem', fontSize: '14px', fontWeight: 600, cursor: 'pointer', borderRadius: '6px', transition: 'all 0.3s', boxShadow: currentPage === 'search-page' ? '0 0 12px #5BC0BE' : 'none' }} onClick={() => setCurrentPage('search-page')}>Uçuş Seferleri</button>
                                    <button style={{ background: currentPage === 'bookings-page' ? '#5BC0BE' : 'transparent', border: 'none', color: currentPage === 'bookings-page' ? '#0B132B' : '#9EAAB6', padding: '0.6rem 1.2rem', fontSize: '14px', fontWeight: 600, cursor: 'pointer', borderRadius: '6px', transition: 'all 0.3s', boxShadow: currentPage === 'bookings-page' ? '0 0 12px #5BC0BE' : 'none' }} onClick={() => setCurrentPage('bookings-page')}>Rezervasyonlarım</button>
                                </>
                            )}
                            {currentUser.role === 'Admin' && (
                                <button style={{ background: currentPage === 'admin-page' ? '#5BC0BE' : 'transparent', border: 'none', color: currentPage === 'admin-page' ? '#0B132B' : '#9EAAB6', padding: '0.6rem 1.2rem', fontSize: '14px', fontWeight: 600, cursor: 'pointer', borderRadius: '6px', transition: 'all 0.3s', boxShadow: currentPage === 'admin-page' ? '0 0 12px #5BC0BE' : 'none' }} onClick={() => setCurrentPage('admin-page')}>Yönetim Paneli (Admin)</button>
                            )}
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', fontSize: '14px', background: '#1C2541', padding: '0.5rem 1rem', borderRadius: '30px', border: '1px solid rgba(91, 192, 190, 0.2)' }}>
                            <span>{currentUser.name} {currentUser.role === 'Admin' && '(Yönetici)'}</span>
                            <button style={{ background: 'transparent', border: 'none', color: '#D90429', cursor: 'pointer', fontSize: '13px', marginLeft: '8px', textDecoration: 'underline' }} onClick={handleLogout}>Çıkış</button>
                        </div>
                    </nav>

                    <div style={{ maxWidth: '1200px', margin: '2rem auto', padding: '0 1.5rem' }}>

                        {/* --- SAYFA A: SEFER SORGULAMA --- */}
                        {currentPage === 'search-page' && currentUser.role !== 'Admin' && (
                            <div style={{ animation: 'fadeIn 0.4s ease-in-out forwards' }}>
                                <div style={{ background: 'rgba(28, 37, 65, 0.65)', border: '1px solid rgba(91, 192, 190, 0.2)', borderRadius: '12px', padding: '2rem', marginBottom: '2rem', boxShadow: '0 8px 32px rgba(0,0,0,0.3)' }}>
                                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1.5rem', alignItems: 'flex-end' }}>
                                        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', textAlign: 'left' }}>
                                            <label style={{ fontSize: '12px', color: '#9EAAB6', textTransform: 'uppercase' }}>Kalkış Heliportu</label>
                                            <select className="react-form-control" value={searchFrom} onChange={(e) => setSearchFrom(e.target.value)}>
                                                {INITIAL_LOCATIONS.map(l => <option key={l.id} value={l.id}>{l.code} - {l.city}</option>)}
                                            </select>
                                        </div>
                                        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', textAlign: 'left' }}>
                                            <label style={{ fontSize: '12px', color: '#9EAAB6', textTransform: 'uppercase' }}>Varış Heliportu</label>
                                            <select className="react-form-control" value={searchTo} onChange={(e) => setSearchTo(e.target.value)}>
                                                {INITIAL_LOCATIONS.map(l => <option key={l.id} value={l.id}>{l.code} - {l.city}</option>)}
                                            </select>
                                        </div>
                                        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', textAlign: 'left' }}>
                                            <label style={{ fontSize: '12px', color: '#9EAAB6', textTransform: 'uppercase' }}>Uçuş Tarihi</label>
                                            <input type="date" className="react-form-control" value={searchDate} min={new Date().toISOString().split('T')[0]} onChange={(e) => setSearchDate(e.target.value)} />
                                        </div>
                                        <button className="react-btn-primary" style={{ height: '48px' }} onClick={executeSearch}>🔍 Seferleri Sorgula</button>
                                    </div>
                                </div>

                                <h2 style={{ color: '#6FFFE9', fontSize: '22px', borderLeft: '4px solid #5BC0BE', paddingLeft: '10px', marginBottom: '1.5rem' }}>Müsait Helikopter Uçuşları</h2>

                                <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '1.2rem', marginTop: '1.5rem' }}>
                                    {!hasSearched && <div style={{ textAlign: 'center', padding: '3rem', color: '#9EAAB6', fontStyle: 'italic' }}>Kriterleri seçip arama yapın.</div>}
                                    {hasSearched && filteredFlights.length === 0 && (
                                        <div style={{ textAlign: 'center', padding: '3rem', color: '#9EAAB6', fontStyle: 'italic' }}>Kriterlere uygun uçuş planı bulunamadı.</div>
                                    )}
                                    {hasSearched && filteredFlights.map(f => {
                                        const fl = INITIAL_LOCATIONS.find(l => l.id === f.fromLocationId);
                                        const tl = INITIAL_LOCATIONS.find(l => l.id === f.toLocationId);
                                        const h = HELICOPTERS.find(heli => heli.id === f.helicopterId);
                                        const reservedSeats = bookings
                                            .filter(b => b.flightId === f.id && b.bookingStatus !== 'Cancelled')
                                            .reduce((sum, b) => sum + b.seats.length, 0);
                                        const freeSeats = h.capacity - reservedSeats;

                                        return (
                                            <div key={f.id} style={{ background: 'rgba(28, 37, 65, 0.65)', border: '1px solid rgba(91, 192, 190, 0.2)', borderRadius: '10px', padding: '1.5rem', display: 'grid', gridTemplateColumns: '2fr 1.5fr 1fr 1fr', alignItems: 'center', gap: '1.5rem' }}>
                                                <div style={{ display: 'flex', alignItems: 'center', gap: '15px' }}>
                                                    <div><strong>{fl.code}</strong><br /><small>{fl.city}</small></div>
                                                    <div style={{ flexGrow: 1, maxWidth: '80px', height: '2px', background: 'rgba(91, 192, 190, 0.2)', position: 'relative' }}>
                                                        <span style={{ position: 'absolute', top: '-10px', left: '40%', fontSize: '14px' }}>🚁</span>
                                                    </div>
                                                    <div><strong>{tl.code}</strong><br /><small>{tl.city}</small></div>
                                                </div>
                                                <div><strong>Saat: {f.time}</strong><br /><small>{f.date}</small></div>
                                                <div>
                                                    <small>{h.model}</small><br />
                                                    <span style={{ color: freeSeats > 0 ? '#5BC0BE' : '#D90429' }}>{freeSeats > 0 ? `Boş Koltuk: ${freeSeats}` : 'Koltuk Kalmadı'}</span>
                                                </div>
                                                <div style={{ textAlign: 'right' }}>
                                                    <div style={{ fontSize: '22px', fontWeight: 700, color: '#E8B86D' }}>₺{f.price.toLocaleString('tr-TR')}</div>
                                                    <button className="react-btn-primary" style={{ padding: '4px 10px', fontSize: '12px', marginTop: '5px' }} disabled={freeSeats === 0} onClick={() => openBookingModal(f)}>Koltuk Seç</button>
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            </div>
                        )}

                        {/* --- SAYFA B: REZERVASYONLARIM --- */}
                        {currentPage === 'bookings-page' && currentUser.role !== 'Admin' && (
                            <div style={{ animation: 'fadeIn 0.4s ease-in-out forwards' }}>
                                <h2 style={{ color: '#6FFFE9', fontSize: '22px', borderLeft: '4px solid #5BC0BE', paddingLeft: '10px', marginBottom: '1.5rem' }}>Rezervasyon Geçmişiniz ve Biletleriniz</h2>
                                {bookings.filter(b => b.userId === currentUser.id).length === 0 ? (
                                    <div style={{ textAlign: 'center', padding: '3rem', color: '#9EAAB6', fontStyle: 'italic' }}>Kayıtlı uçuş biletiniz bulunmuyor.</div>
                                ) : (
                                    bookings.filter(b => b.userId === currentUser.id).map(b => {
                                        const f = flights.find(flight => flight.id === b.flightId);
                                        const fl = INITIAL_LOCATIONS.find(l => l.id === f.fromLocationId);
                                        const tl = INITIAL_LOCATIONS.find(l => l.id === f.toLocationId);

                                        return (
                                            <div key={b.bookingId} style={{ background: 'rgba(28, 37, 65, 0.65)', borderLeft: `4px solid ${b.bookingStatus === 'Paid' ? '#38B000' : b.bookingStatus === 'Cancelled' ? '#D90429' : '#F5A623'}`, opacity: b.bookingStatus === 'Cancelled' ? 0.6 : 1, borderRadius: '0 8px 8px 0', padding: '1.5rem', marginBottom: '1rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderTop: '1px solid rgba(91, 192, 190, 0.2)', borderRight: '1px solid rgba(91, 192, 190, 0.2)', borderBottom: '1px solid rgba(91, 192, 190, 0.2)' }}>
                                                <div>
                                                    <div style={{ fontSize: '18px', fontWeight: 700 }}>{fl.city} &rarr; {tl.city}</div>
                                                    <div style={{ fontSize: '13px', color: '#9EAAB6', marginTop: '4px' }}>Sefer: #{f.id} | Tarih: {f.date} | Saat: {f.time} | Txn No: {b.txn}</div>
                                                    <div style={{ display: 'flex', gap: '6px', marginTop: '8px', flexWrap: 'wrap' }}>
                                                        {b.seats.map((s, sIdx) => (
                                                            <span key={sIdx} style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)', padding: '2px 8px', borderRadius: '4px', fontSize: '11px' }}>
                                                                Koltuk {s.seatNo}: {s.name} ({s.weight}kg / {s.gender === 'Female' ? 'K' : 'E'})
                                                            </span>
                                                        ))}
                                                    </div>
                                                </div>
                                                <div style={{ textAlign: 'right', display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '8px' }}>
                                                    <span style={{ padding: '4px 10px', borderRadius: '20px', fontSize: '11px', fontWeight: 700, textTransform: 'uppercase', background: b.bookingStatus === 'Paid' ? 'rgba(56, 176, 0, 0.15)' : 'rgba(219, 4, 41, 0.15)', color: b.bookingStatus === 'Paid' ? '#38B000' : '#D90429' }}>
                                                        {b.bookingStatus}
                                                    </span>
                                                    <span style={{ fontWeight: 700, color: '#E8B86D' }}>Mutabakat: ₺{b.totalPrice.toLocaleString('tr-TR')}</span>
                                                    {b.bookingStatus === 'Paid' && (
                                                        <button style={{ background: 'transparent', border: '1px solid #D90429', color: '#D90429', padding: '2px 8px', fontSize: '12px', borderRadius: '4px', cursor: 'pointer' }} onClick={() => cancelBooking(b.bookingId)}>İptal Et</button>
                                                    )}
                                                </div>
                                            </div>
                                        );
                                    })
                                )}
                            </div>
                        )}

                        {/* --- SAYFA C: YÖNETİM PANELİ (ADMIN) --- */}
                        {currentPage === 'admin-page' && currentUser.role === 'Admin' && (
                            <div style={{ animation: 'fadeIn 0.4s ease-in-out forwards' }}>
                                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1.5rem', marginBottom: '2rem' }}>
                                    <div style={{ background: 'rgba(28, 37, 65, 0.65)', border: '1px solid rgba(91, 192, 190, 0.2)', borderRadius: '8px', padding: '1.5rem', textAlign: 'center' }}>
                                        <div style={{ color: '#9EAAB6', fontSize: '14px' }}>Toplam Brüt Ciro</div>
                                        <div style={{ fontSize: '28px', fontWeight: 700, color: '#6FFFE9', marginTop: '5px' }}>₺{totalRevenue.toLocaleString('tr-TR')}</div>
                                    </div>
                                    <div style={{ background: 'rgba(28, 37, 65, 0.65)', border: '1px solid rgba(91, 192, 190, 0.2)', borderRadius: '8px', padding: '1.5rem', textAlign: 'center' }}>
                                        <div style={{ color: '#9EAAB6', fontSize: '14px' }}>Satılan Toplam Koltuk</div>
                                        <div style={{ fontSize: '28px', fontWeight: 700, color: '#6FFFE9', marginTop: '5px' }}>{totalSeatsSold} Koltuk</div>
                                    </div>
                                    <div style={{ background: 'rgba(28, 37, 65, 0.65)', border: '1px solid rgba(91, 192, 190, 0.2)', borderRadius: '8px', padding: '1.5rem', textAlign: 'center' }}>
                                        <div style={{ color: '#9EAAB6', fontSize: '14px' }}>Sistemdeki Sefer Sayısı</div>
                                        <div style={{ fontSize: '28px', fontWeight: 700, color: '#6FFFE9', marginTop: '5px' }}>{flights.length}</div>
                                    </div>
                                </div>

                                <h2 style={{ color: '#6FFFE9', fontSize: '22px', borderLeft: '4px solid #5BC0BE', paddingLeft: '10px', marginBottom: '1.5rem' }}>Sistem Genelindeki Tüm İşlemler (Payments & Bookings)</h2>

                                <div style={{ overflowX: 'auto', background: 'rgba(28, 37, 65, 0.65)', border: '1px solid rgba(91, 192, 190, 0.2)', borderRadius: '8px' }}>
                                    <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '14px' }}>
                                        <thead>
                                            <tr style={{ background: 'rgba(11, 19, 43, 0.6)', color: '#5BC0BE' }}>
                                                <th style={{ padding: '1rem' }}>Rezervasyon ID</th>
                                                <th style={{ padding: '1rem' }}>Müşteri</th>
                                                <th style={{ padding: '1rem' }}>Güzergah</th>
                                                <th style={{ padding: '1rem' }}>Yolcu / Koltuk Detayları (BookingSeats)</th>
                                                <th style={{ padding: '1rem' }}>Ödeme Metodu</th>
                                                <th style={{ padding: '1rem' }}>İşlem (Txn) No</th>
                                                <th style={{ padding: '1rem' }}>Toplam Tutar</th>
                                                <th style={{ padding: '1rem' }}>Durum</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {bookings.map(b => {
                                                const f = flights.find(flight => flight.id === b.flightId);
                                                const fl = INITIAL_LOCATIONS.find(l => l.id === f.fromLocationId);
                                                const tl = INITIAL_LOCATIONS.find(l => l.id === f.toLocationId);

                                                return (
                                                    <tr key={b.bookingId} style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                                                        <td style={{ padding: '1rem' }}><strong>#REZ-{b.bookingId}</strong></td>
                                                        <td style={{ padding: '1rem' }}>{b.userFullName}</td>
                                                        <td style={{ padding: '1rem' }}>{fl.code} &rarr; {tl.code}</td>
                                                        <td style={{ padding: '1rem', fontSize: '12px' }}>
                                                            {b.seats.map((s, sIdx) => (
                                                                <div key={sIdx}>No {s.seatNo}: {s.name} ({s.weight}kg)</div>
                                                            ))}
                                                        </td>
                                                        <td style={{ padding: '1rem' }}>{b.method || '-'}</td>
                                                        <td style={{ padding: '1rem' }}><small style={{ color: '#6FFFE9' }}>{b.txn || '-'}</small></td>
                                                        <td style={{ padding: '1rem', fontWeight: 700, color: '#E8B86D' }}>₺{b.totalPrice.toLocaleString('tr-TR')}</td>
                                                        <td style={{ padding: '1rem' }}>
                                                            <span style={{ padding: '4px 10px', borderRadius: '20px', fontSize: '11px', fontWeight: 700, textTransform: 'uppercase', background: b.bookingStatus === 'Paid' ? 'rgba(56, 176, 0, 0.15)' : 'rgba(219, 4, 41, 0.15)', color: b.bookingStatus === 'Paid' ? '#38B000' : '#D90429' }}>
                                                                {b.bookingStatus}
                                                            </span>
                                                        </td>
                                                    </tr>
                                                );
                                            })}
                                        </tbody>
                                    </table>
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            )}

            {/* --- 3. REZERVASYON MODAL (POPUP & ADIMLI FORM) --- */}
            {isModalOpen && selectedFlight && (
                <div style={{ position: 'fixed', inset: 0, background: 'rgba(11, 19, 43, 0.85)', backdropFilter: 'blur(8px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, padding: '1rem', opacity: 1, pointerEvents: 'auto', transition: 'opacity 0.3s' }}>
                    <div style={{ background: '#1C2541', border: '1px solid rgba(91, 192, 190, 0.2)', borderRadius: '12px', width: '100%', maxWidth: '580px', maxHeight: '90vh', display: 'flex', flexDirection: 'column', boxShadow: '0 10px 40px rgba(0,0,0,0.5)' }}>

                        <div style={{ padding: '1.2rem 1.5rem', borderBottom: '1px solid rgba(255,255,255,0.08)', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                            <h3 style={{ margin: 0, color: '#6FFFE9' }}>
                                {modalStep === 1 ? '1. Adım: Yolcu Koltuk Bilgileri (BookingSeats)' : '2. Adım: Ödeme Doğrulama (Payments)'}
                            </h3>
                            <button style={{ background: 'transparent', border: 'none', color: '#9EAAB6', fontSize: '24px', cursor: 'pointer' }} onClick={() => setIsModalOpen(false)}>&times;</button>
                        </div>

                        <div style={{ padding: '1.5rem', overflowY: 'auto', flexGrow: 1 }}>
                            {/* ADIM 1: Yolcu Ekleme */}
                            {modalStep === 1 && (
                                <div>
                                    <div style={{ background: 'rgba(255,255,255,0.03)', padding: '1rem', borderRadius: '6px', marginBottom: '1.5rem', fontSize: '14px', border: '1px solid rgba(91, 192, 190, 0.2)' }}>
                                        <div style={{ fontWeight: 700, fontSize: '16px', marginBottom: '5px' }}>
                                            {INITIAL_LOCATIONS.find(l => l.id === selectedFlight.fromLocationId)?.city} &rarr; {INITIAL_LOCATIONS.find(l => l.id === selectedFlight.toLocationId)?.city}
                                        </div>
                                        <div style={{ color: '#9EAAB6' }}>Tarih: {selectedFlight.date} | Tarife: {selectedFlight.time}</div>
                                    </div>

                                    <div style={{ display: 'flex', alignItems: 'center', gap: '15px', marginBottom: '1.5rem', background: 'rgba(0,0,0,0.2)', padding: '0.8rem 1rem', borderRadius: '6px' }}>
                                        <span style={{ fontWeight: 600, flexGrow: 1 }}>Koltuk / Yolcu Sayısı (PassengerCount):</span>
                                        <button style={{ background: '#3A506B', color: 'white', border: 'none', width: '32px', height: '32px', borderRadius: '4px', fontSize: '18px', cursor: 'pointer' }} onClick={() => updatePaxCount(-1)}>-</button>
                                        <span style={{ fontSize: '18px', fontWeight: 700, width: '20px', textAlign: 'center' }}>{currentPaxCount}</span>
                                        <button style={{ background: '#3A506B', color: 'white', border: 'none', width: '32px', height: '32px', borderRadius: '4px', fontSize: '18px', cursor: 'pointer' }} onClick={() => updatePaxCount(1)}>+</button>
                                    </div>

                                    {/* Dinamik Yolcu Grid Satırları */}
                                    {passengerDetails.map((passenger, index) => (
                                        <div key={index} style={{ background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.05)', padding: '1rem', borderRadius: '6px', marginBottom: '1rem' }}>
                                            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '12px', fontSize: '12px' }}>
                                                <span style={{ color: '#6FFFE9', fontWeight: 700 }}>Yolcu #{index + 1}</span>
                                                <span>Atanan Koltuk No: <strong>(Sistem Atayacak)</strong></span>
                                            </div>
                                            <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr', gap: '10px' }}>
                                                <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                                                    <label style={{ fontSize: '11px', color: '#9EAAB6', textTransform: 'uppercase' }}>Ad Soyad</label>
                                                    <input type="text" className="react-form-control" placeholder="Ad Soyad" value={passenger.name} onChange={(e) => handlePassengerChange(index, 'name', e.target.value)} />
                                                </div>
                                                <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                                                    <label style={{ fontSize: '11px', color: '#9EAAB6', textTransform: 'uppercase' }}>Kilo (kg)</label>
                                                    <input type="number" className="react-form-control" placeholder="Kilo" value={passenger.weight} onChange={(e) => handlePassengerChange(index, 'weight', e.target.value)} />
                                                </div>
                                                <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                                                    <label style={{ fontSize: '11px', color: '#9EAAB6', textTransform: 'uppercase' }}>Cinsiyet</label>
                                                    <select className="react-form-control" value={passenger.gender} onChange={(e) => handlePassengerChange(index, 'gender', e.target.value)}>
                                                        <option value="Female">Kadın</option>
                                                        <option value="Male">Erkek</option>
                                                    </select>
                                                </div>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}

                            {/* ADIM 2: Ödeme Metodu */}
                            {modalStep === 2 && (
                                <div>
                                    <h4 style={{ marginBottom: '1rem', color: '#E8B86D' }}>💳 Güvenli Ödeme Aşaması</h4>
                                    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', textAlign: 'left', marginBottom: '1rem' }}>
                                        <label style={{ fontSize: '12px', color: '#9EAAB6', textTransform: 'uppercase' }}>Ödeme Yöntemi (PaymentMethod)</label>
                                        <select className="react-form-control" value={paymentMethod} onChange={(e) => setPaymentMethod(e.target.value)}>
                                            <option value="Credit Card">Credit Card (Kredi Kartı)</option>
                                            <option value="Bank Transfer">Bank Transfer (EFT / Havale)</option>
                                            <option value="Cash">Cash (Nakit)</option>
                                        </select>
                                    </div>
                                    <div style={{ background: 'rgba(0,0,0,0.2)', padding: '1rem', borderRadius: '6px', marginTop: '1.5rem', fontSize: '14px', lineHeight: 1.6 }}>
                                        <div>Sistem Tarafından Atanacak Parametreler:</div>
                                        <div style={{ color: '#6FFFE9' }}>• TransactionNo: <span>{generatedTxn}</span></div>
                                        <div style={{ color: '#38B000' }}>• PaymentStatus: <strong>Completed</strong> (Otomatik Tetikleyici Aktif)</div>
                                    </div>
                                </div>
                            )}
                        </div>

                        <div style={{ padding: '1rem 1.5rem', borderTop: '1px solid rgba(255,255,255,0.08)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'rgba(11,19,43,0.4)' }}>
                            <div>
                                <span style={{ fontSize: '12px', color: '#9EAAB6', display: 'block' }}>TOPLAM ÖDENECEK</span>
                                <span style={{ fontSize: '22px', fontWeight: 700, color: '#E8B86D' }}>
                                    CNY ₺{(selectedFlight.price * currentPaxCount).toLocaleString('tr-TR')}
                                </span>
                            </div>
                            <div>
                                {modalStep === 1 ? (
                                    <button className="react-btn-primary" style={{ width: 'auto' }} onClick={goToPaymentStep}>Ödeme Adımına Geç &rarr;</button>
                                ) : (
                                    <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
                                        <button style={{ color: 'white', background: 'transparent', border: 'none', cursor: 'pointer', fontSize: '14px' }} onClick={() => setModalStep(1)}>&larr; Geri Dön</button>
                                        <button className="react-btn-primary" style={{ width: 'auto' }} onClick={completeBookingTransaction}>Ödemeyi Tamamla ve Bileti Al</button>
                                    </div>
                                )}
                            </div>
                        </div>

                    </div>
                </div>
            )}
        </div>
    );
}