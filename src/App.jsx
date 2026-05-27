import { useState } from 'react';

// MOCK VERİLER (Paylaştığınız SQL Veritabanı Kayıtları ile %100 Uyumlu)
const INITIAL_LOCATIONS = [
    { id: 1, code: 'IST', city: 'İstanbul', name: 'Istanbul Heliport' },
    { id: 2, code: 'BOD', city: 'Bodrum', name: 'Bodrum Marina Pad' },
    { id: 3, code: 'ANT', city: 'Antalya', name: 'Antalya VIP Port' },
    { id: 4, code: 'CAP', city: 'Kapadokya', name: 'Cappadocia Helipad' },
    { id: 5, code: 'IZM', city: 'İzmir', name: 'Izmir Executive Pad' }
];

const HELICOPTERS = [
    { id: 1, model: 'Airbus H125', capacity: 6, registration: 'TC-H001' },
    { id: 2, model: 'Bell 429', capacity: 7, registration: 'TC-H002' },
    { id: 3, model: 'Leonardo AW109', capacity: 6, registration: 'TC-H003' }
];

const INITIAL_FLIGHTS = [
    { id: 1, helicopterId: 1, fromLocationId: 1, toLocationId: 2, date: '2026-05-15', time: '09:00', price: 16000, status: 'Scheduled' },
    { id: 2, helicopterId: 2, fromLocationId: 1, toLocationId: 2, date: '2026-05-16', time: '14:00', price: 17000, status: 'Scheduled' },
    { id: 3, helicopterId: 3, fromLocationId: 2, toLocationId: 3, date: '2026-05-17', time: '11:00', price: 12500, status: 'Scheduled' }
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
    const [authTab, setAuthTab] = useState('login');
    const [currentPage, setCurrentPage] = useState('search-page');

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

    // --- YENİ PROFESYONEL KART ÖDEME STATE'LERİ ---
    const [cardNo, setCardNo] = useState('');
    const [cardName, setCardName] = useState('');
    const [cardExpiry, setCardExpiry] = useState('');
    const [cardCvc, setCardCvc] = useState('');
    const [isPaying, setIsPaying] = useState(false);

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

    // SQL sp_GetAvailableSeats mantığıyla boş koltukları bulma simülasyonu
    const getAvailableSeatsForFlight = (flightId, helicopterCapacity) => {
        const occupiedSeats = [];
        bookings
            .filter(b => b.flightId === flightId && b.bookingStatus !== 'Cancelled')
            .forEach(b => b.seats.forEach(s => occupiedSeats.push(s.seatNo)));

        const available = [];
        for (let i = 1; i <= helicopterCapacity; i++) {
            if (!occupiedSeats.includes(i)) available.push(i);
        }
        return available;
    };

    const openBookingModal = (flight) => {
        setSelectedFlight(flight);
        setCurrentPaxCount(1);
        setModalStep(1);

        // Kart formunu temizle
        setCardNo(''); setCardName(''); setCardExpiry(''); setCardCvc(''); setIsPaying(false);
        setPaymentMethod('Credit Card');

        setPassengerDetails([{ name: currentUser?.name || '', weight: '70', gender: 'Female' }]);
        setIsModalOpen(true);
    };

    const updatePaxCount = (change) => {
        const h = HELICOPTERS.find(heli => heli.id === selectedFlight.helicopterId);
        const availableSeats = getAvailableSeatsForFlight(selectedFlight.id, h.capacity);
        const maxFree = availableSeats.length;

        let newVal = currentPaxCount + change;
        if (newVal < 1) newVal = 1;
        if (newVal > maxFree) {
            alert(`Bu uçuşta sadece ${maxFree} kişilik boş yer kalmıştır!`);
            return;
        }

        setCurrentPaxCount(newVal);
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
        setGeneratedTxn('TXN' + Math.floor(20260000 + Math.random() * 99999));
        setModalStep(2);
    };

    // Kredi Kartı Maske Fonksiyonları
    const formatCardNo = (value) => {
        return value.replace(/\s?/g, '').replace(/(\d{4})/g, '$1 ').trim().substring(0, 19);
    };
    const formatExpiry = (value) => {
        return value.replace(/\//g, '').replace(/(\d{2})/g, '$1/').trim().substring(0, 5);
    };

    const completeBookingTransaction = () => {
        if (paymentMethod === 'Credit Card') {
            if (cardNo.length < 19 || !cardName || cardExpiry.length < 5 || cardCvc.length < 3) {
                alert('Lütfen geçerli kart bilgilerini eksiksiz doldurun!');
                return;
            }
        }

        setIsPaying(true);

        // SQL Prosedürü ve Trigger simülasyonu (Yükleniyor animasyonu efekti)
        setTimeout(() => {
            const h = HELICOPTERS.find(heli => heli.id === selectedFlight.helicopterId);
            const availableSeats = getAvailableSeatsForFlight(selectedFlight.id, h.capacity);

            const finalSeatsData = passengerDetails.map((p, idx) => {
                return {
                    seatNo: availableSeats[idx], // sp_GetAvailableSeats'den sırayla boş koltuğu eşleştirir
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
                bookingStatus: 'Paid', // TR_PaymentCompleted tetiklendi ve 'Paid' yaptı
                method: paymentMethod,
                txn: generatedTxn,
                seats: finalSeatsData
            };

            setBookings(prev => [...prev, newBooking]);
            setIsPaying(false);
            setIsModalOpen(false);
            alert(`Ödeme Başarıyla Tamamlandı!`);
            executeSearch();
        }, 1500);
    };

    const cancelBooking = (bId) => {
        if (window.confirm("Bu rezervasyonu ve koltuk haklarınızı iptal etmek istediğinize emin misiniz?")) {
            setBookings(prev => prev.map(b => b.bookingId === bId ? { ...b, bookingStatus: 'Cancelled' } : b));
        }
    };

    // Admin Hesaplamaları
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
            margin: 0, padding: 0, boxSizing: 'border-box'
        }}>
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

            {/* --- 1. AUTH SCREEN --- */}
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

                        {authTab === 'login' && (
                            <div>
                                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', textAlign: 'left', marginBottom: '1rem' }}>
                                    <label style={{ fontSize: '12px', color: '#9EAAB6', textTransform: 'uppercase' }}>E-Posta Adresi</label>
                                    <input type="email" className="react-form-control" placeholder="E-posta adresinizi girin" value={loginEmail} onChange={(e) => setLoginEmail(e.target.value)} />
                                </div>
                                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', textAlign: 'left', marginBottom: '1rem' }}>
                                    <label style={{ fontSize: '12px', color: '#9EAAB6', textTransform: 'uppercase' }}>Şifre</label>
                                    <input type="password" className="react-form-control" placeholder="••••" value={loginPassword} onChange={(e) => setLoginPassword(e.target.value)} />
                                </div>
                                <button className="react-btn-primary" style={{ marginTop: '1rem' }} onClick={handleLogin}>Sisteme Giriş Yap</button>
                            </div>
                        )}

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
                                <button className="react-btn-primary" onClick={handleRegister}>Hesap Oluştur ve Kaydet</button>
                            </div>
                        )}
                    </div>
                </div>
            )}

            {/* --- 2. LAYOUT --- */}
            {currentUser && (
                <div>
                    <nav style={{ background: 'rgba(11, 19, 43, 0.85)', backdropFilter: 'blur(12px)', borderBottom: '1px solid rgba(91, 192, 190, 0.2)', padding: '0 2rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between', height: '70px', position: 'sticky', top: 0, zIndex: 100 }}>
                        <div style={{ fontSize: '20px', fontWeight: 700, color: '#6FFFE9' }}>🚁 AERO-RESERVE</div>
                        <div style={{ display: 'flex', gap: '8px' }}>
                            {currentUser.role !== 'Admin' && (
                                <>
                                    <button style={{ background: currentPage === 'search-page' ? '#5BC0BE' : 'transparent', border: 'none', color: currentPage === 'search-page' ? '#0B132B' : '#9EAAB6', padding: '0.6rem 1.2rem', fontSize: '14px', fontWeight: 600, cursor: 'pointer', borderRadius: '6px' }} onClick={() => setCurrentPage('search-page')}>Uçuş Seferleri</button>
                                    <button style={{ background: currentPage === 'bookings-page' ? '#5BC0BE' : 'transparent', border: 'none', color: currentPage === 'bookings-page' ? '#0B132B' : '#9EAAB6', padding: '0.6rem 1.2rem', fontSize: '14px', fontWeight: 600, cursor: 'pointer', borderRadius: '6px' }} onClick={() => setCurrentPage('bookings-page')}>Rezervasyonlarım</button>
                                </>
                            )}
                            {currentUser.role === 'Admin' && (
                                <button style={{ background: currentPage === 'admin-page' ? '#5BC0BE' : 'transparent', border: 'none', color: currentPage === 'admin-page' ? '#0B132B' : '#9EAAB6', padding: '0.6rem 1.2rem', fontSize: '14px', fontWeight: 600, cursor: 'pointer', borderRadius: '6px' }} onClick={() => setCurrentPage('admin-page')}>Yönetim Paneli (Admin)</button>
                            )}
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', fontSize: '14px', background: '#1C2541', padding: '0.5rem 1rem', borderRadius: '30px', border: '1px solid rgba(91, 192, 190, 0.2)' }}>
                            <span>{currentUser.name} {currentUser.role === 'Admin' && '(Admin)'}</span>
                            <button style={{ background: 'transparent', border: 'none', color: '#D90429', cursor: 'pointer', textDecoration: 'underline' }} onClick={handleLogout}>Çıkış</button>
                        </div>
                    </nav>

                    <div style={{ maxWidth: '1200px', margin: '2rem auto', padding: '0 1.5rem' }}>

                        {/* SEARCH PAGE */}
                        {currentPage === 'search-page' && currentUser.role !== 'Admin' && (
                            <div>
                                <div style={{ background: 'rgba(28, 37, 65, 0.65)', border: '1px solid rgba(91, 192, 190, 0.2)', borderRadius: '12px', padding: '2rem', marginBottom: '2rem' }}>
                                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1.5rem', alignItems: 'flex-end' }}>
                                        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                                            <label style={{ fontSize: '12px', color: '#9EAAB6' }}>Kalkış Heliportu</label>
                                            <select className="react-form-control" value={searchFrom} onChange={(e) => setSearchFrom(e.target.value)}>
                                                {INITIAL_LOCATIONS.map(l => <option key={l.id} value={l.id}>{l.name} ({l.city})</option>)}
                                            </select>
                                        </div>
                                        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                                            <label style={{ fontSize: '12px', color: '#9EAAB6' }}>Varış Heliportu</label>
                                            <select className="react-form-control" value={searchTo} onChange={(e) => setSearchTo(e.target.value)}>
                                                {INITIAL_LOCATIONS.map(l => <option key={l.id} value={l.id}>{l.name} ({l.city})</option>)}
                                            </select>
                                        </div>
                                        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                                            <label style={{ fontSize: '12px', color: '#9EAAB6' }}>Uçuş Tarihi</label>
                                            <input type="date" className="react-form-control" value={searchDate} onChange={(e) => setSearchDate(e.target.value)} />
                                        </div>
                                        <button className="react-btn-primary" style={{ height: '48px' }} onClick={executeSearch}>🔍 Seferleri Sorgula</button>
                                    </div>
                                </div>

                                <h2>Müsait Helikopter Uçuşları</h2>
                                <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '1.2rem' }}>
                                    {!hasSearched && <div style={{ textAlign: 'center', padding: '3rem', color: '#9EAAB6', fontStyle: 'italic' }}>Kriterleri seçip arama yapın.</div>}
                                    {hasSearched && filteredFlights.length === 0 && <div style={{ textAlign: 'center', padding: '3rem', color: '#9EAAB6', fontStyle: 'italic' }}>Kriterlere uygun uçuş planı bulunamadı.</div>}
                                    {hasSearched && filteredFlights.map(f => {
                                        const fl = INITIAL_LOCATIONS.find(l => l.id === f.fromLocationId);
                                        const tl = INITIAL_LOCATIONS.find(l => l.id === f.toLocationId);
                                        const h = HELICOPTERS.find(heli => heli.id === f.helicopterId);
                                        const availableSeats = getAvailableSeatsForFlight(f.id, h.capacity);

                                        return (
                                            <div key={f.id} style={{ background: 'rgba(28, 37, 65, 0.65)', border: '1px solid rgba(91, 192, 190, 0.2)', borderRadius: '10px', padding: '1.5rem', display: 'grid', gridTemplateColumns: '2fr 1.5fr 1fr 1fr', alignItems: 'center', gap: '1.5rem' }}>
                                                <div>
                                                    <strong>{fl.code}</strong> <small>({fl.city})</small> ➔ <strong>{tl.code}</strong> <small>({tl.city})</small>
                                                </div>
                                                <div><strong>Saat: {f.time}</strong><br /><small>{f.date}</small></div>
                                                <div>
                                                    <small>{h.model}</small><br />
                                                    <span style={{ color: availableSeats.length > 0 ? '#5BC0BE' : '#D90429' }}>Boş Koltuk: {availableSeats.length}</span>
                                                </div>
                                                <div style={{ textAlign: 'right' }}>
                                                    <div style={{ fontSize: '22px', fontWeight: 700, color: '#E8B86D' }}>₺{f.price.toLocaleString('tr-TR')}</div>
                                                    <button className="react-btn-primary" style={{ padding: '4px 10px', fontSize: '12px', marginTop: '5px' }} disabled={availableSeats.length === 0} onClick={() => openBookingModal(f)}>Koltuk Seç</button>
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            </div>
                        )}

                        {/* BOOKINGS PAGE */}
                        {currentPage === 'bookings-page' && currentUser.role !== 'Admin' && (
                            <div>
                                <h2>Rezervasyon Geçmişiniz ve Biletleriniz</h2>
                                {bookings.filter(b => b.userId === currentUser.id).length === 0 ? (
                                    <div style={{ textAlign: 'center', padding: '3rem', color: '#9EAAB6', fontStyle: 'italic' }}>Kayıtlı uçuş biletiniz bulunmuyor.</div>
                                ) : (
                                    bookings.filter(b => b.userId === currentUser.id).map(b => {
                                        const f = flights.find(flight => flight.id === b.flightId);
                                        const fl = INITIAL_LOCATIONS.find(l => l.id === f.fromLocationId);
                                        const tl = INITIAL_LOCATIONS.find(l => l.id === f.toLocationId);

                                        return (
                                            <div key={b.bookingId} style={{ background: 'rgba(28, 37, 65, 0.65)', borderLeft: `4px solid ${b.bookingStatus === 'Paid' ? '#38B000' : '#D90429'}`, borderRadius: '0 8px 8px 0', padding: '1.5rem', marginBottom: '1rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                                <div>
                                                    <div style={{ fontSize: '18px', fontWeight: 700 }}>{fl.city} ➔ {tl.city}</div>
                                                    <div style={{ fontSize: '13px', color: '#9EAAB6' }}>Sefer: #{f.id} | Tarih: {f.date} | Metod: {b.method} | Txn: {b.txn}</div>
                                                    <div style={{ display: 'flex', gap: '6px', marginTop: '8px' }}>
                                                        {b.seats.map((s, idx) => (
                                                            <span key={idx} style={{ background: 'rgba(255,255,255,0.05)', padding: '2px 8px', borderRadius: '4px', fontSize: '11px' }}>Koltuk {s.seatNo}: {s.name} ({s.weight}kg)</span>
                                                        ))}
                                                    </div>
                                                </div>
                                                <div style={{ textAlign: 'right' }}>
                                                    <span style={{ color: b.bookingStatus === 'Paid' ? '#38B000' : '#D90429', fontWeight: 700 }}>{b.bookingStatus.toUpperCase()}</span>
                                                    <div style={{ color: '#E8B86D', fontWeight: 700 }}>₺{b.totalPrice.toLocaleString('tr-TR')}</div>
                                                    {b.bookingStatus === 'Paid' && <button style={{ background: 'transparent', border: '1px solid #D90429', color: '#D90429', padding: '2px 8px', fontSize: '12px', marginTop: '5px', cursor: 'pointer' }} onClick={() => cancelBooking(b.bookingId)}>İptal Et</button>}
                                                </div>
                                            </div>
                                        );
                                    })
                                )}
                            </div>
                        )}

                        {/* ADMIN PAGE */}
                        {currentPage === 'admin-page' && currentUser.role === 'Admin' && (
                            <div>
                                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1.5rem', marginBottom: '2rem' }}>
                                    <div style={{ background: 'rgba(28, 37, 65, 0.65)', padding: '1.5rem', textAlign: 'center', borderRadius: '8px' }}>
                                        <div>Toplam Brüt Ciro</div>
                                        <div style={{ fontSize: '28px', fontWeight: 700, color: '#6FFFE9' }}>₺{totalRevenue.toLocaleString('tr-TR')}</div>
                                    </div>
                                    <div style={{ background: 'rgba(28, 37, 65, 0.65)', padding: '1.5rem', textAlign: 'center', borderRadius: '8px' }}>
                                        <div>Satılan Toplam Koltuk</div>
                                        <div style={{ fontSize: '28px', fontWeight: 700, color: '#6FFFE9' }}>{totalSeatsSold} Koltuk</div>
                                    </div>
                                </div>

                                <h2>Sistem Genelindeki Tüm İşlemler (Payments & Bookings)</h2>
                                <div style={{ overflowX: 'auto', background: 'rgba(28, 37, 65, 0.65)', borderRadius: '8px' }}>
                                    <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                                        <thead>
                                            <tr style={{ background: 'rgba(11, 19, 43, 0.6)', color: '#5BC0BE' }}>
                                                <th style={{ padding: '1rem' }}>Rezervasyon ID</th>
                                                <th style={{ padding: '1rem' }}>Müşteri</th>
                                                <th style={{ padding: '1rem' }}>Güzergah</th>
                                                <th style={{ padding: '1rem' }}>Koltuk Detayları</th>
                                                <th style={{ padding: '1rem' }}>Ödeme Metodu</th>
                                                <th style={{ padding: '1rem' }}>İşlem (Txn) No</th>
                                                <th style={{ padding: '1rem' }}>Tutar</th>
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
                                                        <td style={{ padding: '1rem' }}>{fl.city} ➔ {tl.city}</td>
                                                        <td style={{ padding: '1rem', fontSize: '12px' }}>
                                                            {b.seats.map((s, i) => <div key={i}>No {s.seatNo}: {s.name} ({s.weight}kg)</div>)}
                                                        </td>
                                                        <td style={{ padding: '1rem' }}>{b.method}</td>
                                                        <td style={{ padding: '1rem', color: '#6FFFE9' }}>{b.txn}</td>
                                                        <td style={{ padding: '1rem', fontWeight: 700, color: '#E8B86D' }}>₺{b.totalPrice.toLocaleString('tr-TR')}</td>
                                                        <td style={{ padding: '1rem', color: b.bookingStatus === 'Paid' ? '#38B000' : '#D90429' }}>{b.bookingStatus}</td>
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

            {/* --- UÇUŞ & MODAL SÜRECİ --- */}
            {isModalOpen && selectedFlight && (
                <div style={{ position: 'fixed', inset: 0, background: 'rgba(11, 19, 43, 0.85)', backdropFilter: 'blur(8px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, padding: '1rem' }}>
                    <div style={{ background: '#1C2541', border: '1px solid rgba(91, 192, 190, 0.2)', borderRadius: '12px', width: '100%', maxWidth: modalStep === 2 ? '780px' : '580px', maxHeight: '90vh', display: 'flex', flexDirection: 'column', transition: 'all 0.3s' }}>

                        {/* Modal Header */}
                        <div style={{ padding: '1.2rem 1.5rem', borderBottom: '1px solid rgba(255,255,255,0.08)', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                            <h3 style={{ margin: 0, color: '#6FFFE9' }}>
                                {modalStep === 1 ? '1. Adım: Yolcu Koltuk Bilgileri (BookingSeats)' : '2. Adım: 💳 Güvenli Ödeme Geçidi (Secure Checkout)'}
                            </h3>
                            <button style={{ background: 'transparent', border: 'none', color: '#9EAAB6', fontSize: '24px', cursor: 'pointer' }} onClick={() => setIsModalOpen(false)}>&times;</button>
                        </div>

                        {/* Modal Body */}
                        <div style={{ padding: '1.5rem', overflowY: 'auto', flexGrow: 1 }}>

                            {/* ADIM 1: YOLCU DETAYLARI */}
                            {modalStep === 1 && (
                                <div>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '15px', marginBottom: '1.5rem', background: 'rgba(0,0,0,0.2)', padding: '0.8rem 1rem', borderRadius: '6px' }}>
                                        <span style={{ fontWeight: 600, flexGrow: 1 }}>Yolcu / Koltuk Sayısı:</span>
                                        <button style={{ background: '#3A506B', color: 'white', border: 'none', width: '32px', height: '32px', borderRadius: '4px', cursor: 'pointer' }} onClick={() => updatePaxCount(-1)}>-</button>
                                        <span style={{ fontSize: '18px', fontWeight: 700, width: '20px', textAlign: 'center' }}>{currentPaxCount}</span>
                                        <button style={{ background: '#3A506B', color: 'white', border: 'none', width: '32px', height: '32px', borderRadius: '4px', cursor: 'pointer' }} onClick={() => updatePaxCount(1)}>+</button>
                                    </div>

                                    {passengerDetails.map((passenger, index) => (
                                        <div key={index} style={{ background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(91, 192, 190, 0.1)', padding: '1rem', borderRadius: '6px', marginBottom: '1rem' }}>
                                            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '12px', fontSize: '12px', color: '#6FFFE9' }}>
                                                <strong>Yolcu #{index + 1}</strong>
                                                <span>Koltuk Seçimi: <strong style={{ color: '#E8B86D' }}> Aktif</strong></span>
                                            </div>
                                            <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr', gap: '10px' }}>
                                                <div>
                                                    <label style={{ fontSize: '11px', color: '#9EAAB6' }}>Ad Soyad</label>
                                                    <input type="text" className="react-form-control" value={passenger.name} onChange={(e) => handlePassengerChange(index, 'name', e.target.value)} />
                                                </div>
                                                <div>
                                                    <label style={{ fontSize: '11px', color: '#9EAAB6' }}>Kilo (kg)</label>
                                                    <input type="number" className="react-form-control" value={passenger.weight} onChange={(e) => handlePassengerChange(index, 'weight', e.target.value)} />
                                                </div>
                                                <div>
                                                    <label style={{ fontSize: '11px', color: '#9EAAB6' }}>Cinsiyet</label>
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

                            {/* ADIM 2: PROFESYONEL GERÇEKÇİ ÖDEME EKRANI */}
                            {modalStep === 2 && (
                                <div style={{ display: 'grid', gridTemplateColumns: paymentMethod === 'Credit Card' ? '1fr 1fr' : '1fr', gap: '2rem' }}>

                                    {/* Sol Sütun: Ödeme Tipi ve Girdiler */}
                                    <div>
                                        <div style={{ marginBottom: '1.5rem' }}>
                                            <label style={{ fontSize: '12px', color: '#9EAAB6', textTransform: 'uppercase', display: 'block', marginBottom: '6px' }}>Ödeme Yöntemi Seçin</label>
                                            <select className="react-form-control" value={paymentMethod} onChange={(e) => setPaymentMethod(e.target.value)}>
                                                <option value="Credit Card">💳 Kredi Kartı / Banka Kartı</option>
                                                <option value="Bank Transfer">🏦 Banka Havalesi / EFT</option>
                                                <option value="Cash">💵 Ofiste Nakit Ödeme</option>
                                            </select>
                                        </div>

                                        {paymentMethod === 'Credit Card' && (
                                            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                                                <div>
                                                    <label style={{ fontSize: '11px', color: '#9EAAB6' }}>Kart Üzerindeki İsim</label>
                                                    <input type="text" className="react-form-control" placeholder="AYŞE YILMAZ" value={cardName} onChange={(e) => setCardName(e.target.value.toUpperCase())} />
                                                </div>
                                                <div>
                                                    <label style={{ fontSize: '11px', color: '#9EAAB6' }}>Kart Numarası</label>
                                                    <input type="text" className="react-form-control" placeholder="0000 0000 0000 0000" value={cardNo} onChange={(e) => setCardNo(formatCardNo(e.target.value))} />
                                                </div>
                                                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                                                    <div>
                                                        <label style={{ fontSize: '11px', color: '#9EAAB6' }}>Son Kullanma</label>
                                                        <input type="text" className="react-form-control" placeholder="AA/YY" value={cardExpiry} onChange={(e) => setCardExpiry(formatExpiry(e.target.value))} />
                                                    </div>
                                                    <div>
                                                        <label style={{ fontSize: '11px', color: '#9EAAB6' }}>CVC / CVV</label>
                                                        <input type="password" className="react-form-control" placeholder="***" maxLength="3" value={cardCvc} onChange={(e) => setCardCvc(e.target.value.replace(/\D/g, ''))} />
                                                    </div>
                                                </div>
                                                <div style={{ fontSize: '11px', color: '#9EAAB6', display: 'flex', alignItems: 'center', gap: '6px', marginTop: '5px' }}>
                                                    <input type="checkbox" defaultChecked id="3dsecure" />
                                                    <label htmlFor="3dsecure">3D Secure güvenli ödeme sistemi ile doğrula.</label>
                                                </div>
                                            </div>
                                        )}

                                        {paymentMethod === 'Bank Transfer' && (
                                            <div style={{ background: 'rgba(0,0,0,0.2)', padding: '1rem', borderRadius: '8px', border: '1px dashed rgba(91, 192, 190, 0.3)', fontSize: '13px', lineHeight: 1.6 }}>
                                                <strong style={{ color: '#E8B86D' }}>AeroReserve Havacılık A.Ş.</strong>
                                                <div>Ziraat Bankası TR-92 0001 0009 9012 3456 7890 01</div>
                                                <div style={{ color: '#9EAAB6', fontSize: '11px', marginTop: '8px' }}>⚠️ Lütfen açıklama kısmına otomatik üretilen işlem numarasını yazınız: <strong>{generatedTxn}</strong></div>
                                            </div>
                                        )}

                                        {paymentMethod === 'Cash' && (
                                            <div style={{ background: 'rgba(0,0,0,0.2)', padding: '1rem', borderRadius: '8px', fontSize: '13px', color: '#9EAAB6' }}>
                                                Helikopter biniş kartınız ofisimizde nakit mutabakat yapıldıktan sonra aktif edilecektir. Rezervasyon durumunuz 'Pending' olarak kaydedilecektir.
                                            </div>
                                        )}
                                    </div>

                                    {/* Sağ Sütun: Sanal Kart Tasarımı & Ödeme Özeti */}
                                    {paymentMethod === 'Credit Card' && (
                                        <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                                            {/* Kart Görseli (Glow Efektli Dijital Kart) */}
                                            <div style={{ background: 'linear-gradient(135deg, #1f3c6d 0%, #111b33 100%)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '14px', padding: '1.2rem', boxShadow: '0 8px 20px rgba(0,0,0,0.4)', minHeight: '160px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', position: 'relative', overflow: 'hidden' }}>
                                                <div style={{ position: 'absolute', top: '-20px', right: '-20px', width: '100px', height: '100px', background: 'rgba(111, 255, 233, 0.05)', borderRadius: '50%', blur: '40px' }}></div>
                                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                                    <span style={{ fontSize: '12px', fontWeight: 'bold', color: '#6FFFE9', letterSpacing: '1px' }}>PREMIUM PASS</span>
                                                    <span style={{ fontSize: '18px' }}>💳</span>
                                                </div>
                                                <div style={{ fontSize: '20px', letterSpacing: '3px', margin: '1.5rem 0', fontFamily: 'monospace', color: '#F4F6F9' }}>
                                                    {cardNo || '•••• •••• •••• ••••'}
                                                </div>
                                                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11px', textTransform: 'uppercase', color: '#9EAAB6' }}>
                                                    <div>
                                                        <div style={{ fontSize: '9px', color: 'rgba(255,255,255,0.4)' }}>KART SAHİBİ</div>
                                                        <div>{cardName || 'AD SOYAD'}</div>
                                                    </div>
                                                    <div style={{ textAlign: 'right' }}>
                                                        <div style={{ fontSize: '9px', color: 'rgba(255,255,255,0.4)' }}>SKT</div>
                                                        <div>{cardExpiry || 'AA/YY'}</div>
                                                    </div>
                                                </div>
                                            </div>

                                            {/* Küçük Ödeme Faturası Detayı */}
                                            <div style={{ background: 'rgba(0,0,0,0.15)', padding: '1rem', borderRadius: '8px', fontSize: '13px', display: 'flex', flexDirection: 'column', gap: '6px', border: '1px solid rgba(255,255,255,0.05)' }}>
                                                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                                                    <span style={{ color: '#9EAAB6' }}>Tarife Bedeli ({currentPaxCount} Bilet):</span>
                                                    <span>₺{(selectedFlight.price * currentPaxCount).toLocaleString('tr-TR')}</span>
                                                </div>
                                                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                                                    <span style={{ color: '#9EAAB6' }}>Havalimanı Hizmet/Denge Vergisi:</span>
                                                    <span style={{ color: '#38B000' }}>Dahil</span>
                                                </div>
                                                <hr style={{ border: 'none', borderTop: '1px solid rgba(255,255,255,0.08)' }} />
                                                <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 'bold' }}>
                                                    <span>Veritabanı Kayıt No (Txn):</span>
                                                    <span style={{ color: '#6FFFE9' }}>{generatedTxn}</span>
                                                </div>
                                            </div>
                                        </div>
                                    )}
                                </div>
                            )}
                        </div>

                        {/* Modal Footer */}
                        <div style={{ padding: '1rem 1.5rem', borderTop: '1px solid rgba(255,255,255,0.08)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'rgba(11,19,43,0.4)' }}>
                            <div>
                                <span style={{ fontSize: '12px', color: '#9EAAB6', display: 'block' }}>MUTABAKAT TUTARI</span>
                                <span style={{ fontSize: '24px', fontWeight: 700, color: '#E8B86D' }}>₺{(selectedFlight.price * currentPaxCount).toLocaleString('tr-TR')}</span>
                            </div>
                            <div>
                                {modalStep === 1 ? (
                                    <button className="react-btn-primary" style={{ width: 'auto' }} onClick={goToPaymentStep}>Ödeme Adımına Geç &rarr;</button>
                                ) : (
                                    <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
                                        <button style={{ color: 'white', background: 'transparent', border: 'none', cursor: 'pointer', fontSize: '14px' }} disabled={isPaying} onClick={() => setModalStep(1)}>&larr; Geri Dön</button>
                                        <button className="react-btn-primary" style={{ width: 'auto' }} disabled={isPaying} onClick={completeBookingTransaction}>
                                            {isPaying ? '🔄 SQL İşlemi Doğrulanıyor...' : 'Ödemeyi Güvenli Tamamla'}
                                        </button>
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