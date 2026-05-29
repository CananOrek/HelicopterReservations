import { useEffect, useState } from "react";
import { authService } from "./api/authService";
import { flightService } from "./api/flightService";
import { locationService } from "./api/locationService";
import { bookingService } from "./api/bookingService";
import { bookingSeatService } from "./api/bookingSeatService";
import { paymentService } from "./api/paymentService";

console.log("App.jsx çalışıyor");

const HELICOPTER_FALLBACKS = [
    { id: 1, model: "Airbus H125", capacity: 6, registration: "TC-H001" },
    { id: 2, model: "Bell 429", capacity: 7, registration: "TC-H002" },
    { id: 3, model: "Leonardo AW109", capacity: 6, registration: "TC-H003" }
];

const safeNumber = (value, fallback = 0) => {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : fallback;
};

const getArray = (data) => {
    if (Array.isArray(data)) return data;
    if (Array.isArray(data?.data)) return data.data;
    if (Array.isArray(data?.items)) return data.items;
    return [];
};

export default function AeroReserve() {
    const [locations, setLocations] = useState([]);
    const [flights, setFlights] = useState([]);
    const [bookings, setBookings] = useState([]);
    const [availableSeats, setAvailableSeats] = useState([]);

    const [currentUser, setCurrentUser] = useState(null);
    const [authTab, setAuthTab] = useState("login");
    const [currentPage, setCurrentPage] = useState("search-page");

    const [loginEmail, setLoginEmail] = useState("");
    const [loginPassword, setLoginPassword] = useState("");

    const [regName, setRegName] = useState("");
    const [regEmail, setRegEmail] = useState("");
    const [regPhone, setRegPhone] = useState("");
    const [regPassword, setRegPassword] = useState("");

    const [searchFrom, setSearchFrom] = useState("");
    const [searchTo, setSearchTo] = useState("");
    const [searchDate, setSearchDate] = useState("2026-05-15");
    const [filteredFlights, setFilteredFlights] = useState([]);
    const [hasSearched, setHasSearched] = useState(false);

    const [isModalOpen, setIsModalOpen] = useState(false);
    const [selectedFlight, setSelectedFlight] = useState(null);
    const [modalStep, setModalStep] = useState(1);
    const [currentPaxCount, setCurrentPaxCount] = useState(1);
    const [passengerDetails, setPassengerDetails] = useState([]);
    const [paymentMethod, setPaymentMethod] = useState("Credit Card");
    const [generatedTxn, setGeneratedTxn] = useState("");

    const [cardNo, setCardNo] = useState("");
    const [cardName, setCardName] = useState("");
    const [cardExpiry, setCardExpiry] = useState("");
    const [cardCvc, setCardCvc] = useState("");
    const [isPaying, setIsPaying] = useState(false);

    const normalizeUser = (userData) => {
        const roleID = safeNumber(
            userData?.roleID ??
            userData?.roleId ??
            userData?.role?.roleID ??
            userData?.role?.roleId,
            2
        );

        return {
            id: safeNumber(userData?.userID ?? userData?.userId ?? userData?.id),
            name: userData?.fullName ?? userData?.name ?? userData?.userName ?? "",
            email: userData?.email ?? "",
            roleID,
            role: roleID === 1 ? "Admin" : "Customer"
        };
    };

    const normalizeLocation = (locationData) => {
        const city = locationData?.city ?? locationData?.City ?? "";
        const name =
            locationData?.locationName ??
            locationData?.LocationName ??
            locationData?.name ??
            locationData?.Name ??
            city;

        return {
            id: safeNumber(locationData?.locationID ?? locationData?.locationId ?? locationData?.id),
            code: locationData?.code ?? locationData?.locationCode ?? String(city).slice(0, 3).toUpperCase(),
            city,
            name,
            country: locationData?.country ?? locationData?.Country ?? ""
        };
    };

    const normalizeFlight = (flightData) => {
        const route = flightData?.route ?? flightData?.Route ?? {};
        const helicopter = flightData?.helicopter ?? flightData?.Helicopter ?? {};
        const fromLocation = route?.fromLocation ?? route?.FromLocation ?? {};
        const toLocation = route?.toLocation ?? route?.ToLocation ?? {};

        const helicopterId = safeNumber(
            flightData?.helicopterID ??
            flightData?.helicopterId ??
            helicopter?.helicopterID ??
            helicopter?.helicopterId ??
            helicopter?.id
        );

        const fallbackHelicopter = HELICOPTER_FALLBACKS.find((h) => h.id === helicopterId);

        return {
            id: safeNumber(flightData?.flightID ?? flightData?.flightId ?? flightData?.id),
            routeId: safeNumber(flightData?.routeID ?? flightData?.routeId ?? route?.routeID ?? route?.routeId),
            helicopterId,
            fromLocationId: safeNumber(
                flightData?.fromLocationID ??
                flightData?.fromLocationId ??
                route?.fromLocationID ??
                route?.fromLocationId ??
                fromLocation?.locationID ??
                fromLocation?.locationId ??
                fromLocation?.id
            ),
            toLocationId: safeNumber(
                flightData?.toLocationID ??
                flightData?.toLocationId ??
                route?.toLocationID ??
                route?.toLocationId ??
                toLocation?.locationID ??
                toLocation?.locationId ??
                toLocation?.id
            ),
            date: String(flightData?.flightDate ?? flightData?.date ?? "").slice(0, 10),
            time: String(flightData?.departureTime ?? flightData?.time ?? "").slice(0, 5),
            price: safeNumber(flightData?.price),
            status: flightData?.flightStatus ?? flightData?.status ?? "Scheduled",
            helicopter: {
                id: helicopterId,
                model: helicopter?.model ?? helicopter?.modelName ?? fallbackHelicopter?.model ?? "Helikopter",
                capacity: safeNumber(helicopter?.capacity ?? fallbackHelicopter?.capacity),
                registration: helicopter?.registration ?? helicopter?.registrationNo ?? fallbackHelicopter?.registration ?? ""
            }
        };
    };

    const normalizeBooking = (bookingData) => {
        const payments = bookingData?.payments ?? bookingData?.Payments ?? [];
        const payment = Array.isArray(payments) ? payments[0] ?? {} : {};
        const seats = bookingData?.bookingSeats ?? bookingData?.BookingSeats ?? bookingData?.seats ?? [];
        const flight = bookingData?.flight ?? bookingData?.Flight ?? {};

        return {
            bookingId: safeNumber(bookingData?.bookingID ?? bookingData?.bookingId ?? bookingData?.id),
            userId: safeNumber(
                bookingData?.userID ??
                bookingData?.userId ??
                bookingData?.user?.userID ??
                bookingData?.user?.userId ??
                currentUser?.id
            ),
            userFullName:
                bookingData?.userFullName ??
                bookingData?.user?.fullName ??
                bookingData?.user?.name ??
                currentUser?.name ??
                "",
            flightId: safeNumber(bookingData?.flightID ?? bookingData?.flightId ?? flight?.flightID ?? flight?.flightId),
            totalPrice: safeNumber(bookingData?.totalPrice),
            bookingStatus: bookingData?.bookingStatus ?? "Pending",
            method: bookingData?.method ?? payment?.paymentMethod ?? "",
            txn: bookingData?.txn ?? payment?.transactionNo ?? "",
            seats: getArray(seats).map((seat) => ({
                seatNo: safeNumber(seat?.seatNo ?? seat?.SeatNo),
                name: seat?.passengerFullName ?? seat?.name ?? "",
                weight: seat?.passengerWeight ?? seat?.weight ?? "",
                gender: seat?.gender ?? ""
            }))
        };
    };

    const normalizeAvailableSeats = (seatData) => {
        return getArray(seatData)
            .map((seat) => safeNumber(seat?.seatNo ?? seat?.SeatNo ?? seat))
            .filter((seatNo) => seatNo > 0);
    };

    const findLocation = (id) => {
        return locations.find((location) => location.id === safeNumber(id)) ?? {
            id,
            code: "---",
            city: "Bilinmeyen",
            name: "Bilinmeyen"
        };
    };

    const findFlight = (id) => {
        return flights.find((flight) => flight.id === safeNumber(id));
    };

    const isPaid = (status) => String(status).toLowerCase() === "paid";
    const isCancelled = (status) => String(status).toLowerCase() === "cancelled";

    useEffect(() => {
        const loadData = async () => {
            try {
                const [flightData, locationData] = await Promise.all([
                    flightService.getAll(),
                    locationService.getAll()
                ]);

                const normalizedFlights = getArray(flightData).map(normalizeFlight);
                const normalizedLocations = getArray(locationData).map(normalizeLocation);

                setFlights(normalizedFlights);
                setLocations(normalizedLocations);

                if (normalizedLocations.length >= 2) {
                    setSearchFrom(String(normalizedLocations[0].id));
                    setSearchTo(String(normalizedLocations[1].id));
                }
            } catch (error) {
                console.error("Veri yükleme hatası:", error);
                alert("Veriler backend'den alınamadı.");
            }
        };

        loadData();
    }, []);

    const handleLogin = async () => {
        if (!loginEmail.trim() || !loginPassword) {
            alert("Lütfen e-posta ve şifre alanlarını doldurun.");
            return;
        }

        try {
            const result = await authService.login(loginEmail.trim(), loginPassword);
            const loggedInUser = normalizeUser(result.user ?? result);

            localStorage.setItem("token", result.token);
            setCurrentUser(loggedInUser);

            if (loggedInUser.role === "Admin") {
                setCurrentPage("admin-page");
                const allBookings = await bookingService.getAll();
                setBookings(getArray(allBookings).map(normalizeBooking));
            } else {
                setCurrentPage("search-page");
                const myBookings = await bookingService.getMyBookings();
                setBookings(getArray(myBookings).map(normalizeBooking));
            }

            setLoginEmail("");
            setLoginPassword("");
        } catch (error) {
            console.error("Giriş hatası:", error);
            alert("E-posta veya şifre hatalı.");
        }
    };

   const handleRegister = async () => {
    if (!regName || !regEmail.trim() || !regPhone || !regPassword) {
        alert("Lütfen tüm kayıt alanlarını doldurun.");
        return;
    }

    if (regPassword.length < 6) {
        alert("Şifre en az 6 karakter olmalıdır.");
        return;
    }

    try {
        const result = await authService.register(
            regName.trim(),
            regEmail.trim(),
            regPhone.trim(),
            regPassword
        );

        console.log("Kayıt başarılı:", result);

        alert("Kayıt başarılı. Şimdi giriş yapabilirsiniz.");

        setLoginEmail(regEmail.trim());
        setRegName("");
        setRegEmail("");
        setRegPhone("");
        setRegPassword("");
        setAuthTab("login");
    } catch (error) {
        console.error("Kayıt hatası:", error);
        console.error("Status:", error.response?.status);
        console.error("Backend response:", error.response?.data);

        const backendData = error.response?.data;

        let message = "Kayıt başarısız.";

        if (typeof backendData === "string") {
            message = backendData;
        } else if (backendData?.message) {
            message = backendData.message;
        } else if (backendData?.title) {
            message = backendData.title;
        } else if (backendData?.errors) {
            message = Object.values(backendData.errors).flat().join("\n");
        }

        alert(message);
    }
};

    const handleLogout = () => {
        localStorage.removeItem("token");
        setCurrentUser(null);
        setBookings([]);
        setFilteredFlights([]);
        setHasSearched(false);
        setCurrentPage("search-page");
    };

    const executeSearch = () => {
        const fromId = safeNumber(searchFrom);
        const toId = safeNumber(searchTo);

        if (!fromId || !toId) {
            alert("Lütfen kalkış ve varış noktalarını seçin.");
            return;
        }

        if (fromId === toId) {
            alert("Kalkış ve varış noktaları aynı olamaz!");
            return;
        }

        const filtered = flights.filter((flight) => {
            const sameRoute = flight.fromLocationId === fromId && flight.toLocationId === toId;
            const sameDate = !searchDate || flight.date === searchDate;
            return sameRoute && sameDate;
        });

        setFilteredFlights(filtered);
        setHasSearched(true);
    };

    const openBookingModal = async (flight) => {
        try {
            setSelectedFlight(flight);
            setCurrentPaxCount(1);
            setModalStep(1);
            setCardNo("");
            setCardName("");
            setCardExpiry("");
            setCardCvc("");
            setIsPaying(false);
            setPaymentMethod("Credit Card");
            setGeneratedTxn("");

            const seats = await bookingSeatService.getAvailableSeats(flight.id);
            const normalizedSeats = normalizeAvailableSeats(seats);
            setAvailableSeats(normalizedSeats);

            setPassengerDetails([
                {
                    name: currentUser?.name || "",
                    weight: "70",
                    gender: "Female"
                }
            ]);

            setIsModalOpen(true);
        } catch (error) {
            console.error("Boş koltuk alma hatası:", error);
            alert("Bu uçuş için boş koltuk bilgisi alınamadı.");
        }
    };

    const updatePaxCount = (change) => {
        const maxFree = availableSeats.length;
        let newValue = currentPaxCount + change;

        if (newValue < 1) newValue = 1;

        if (newValue > maxFree) {
            alert(`Bu uçuşta sadece ${maxFree} kişilik boş yer kalmıştır!`);
            return;
        }

        setCurrentPaxCount(newValue);
        setPassengerDetails((previous) => {
            const updated = [...previous];

            if (change > 0) {
                for (let i = 0; i < change; i++) {
                    updated.push({ name: "", weight: "70", gender: "Male" });
                }
            } else {
                updated.splice(newValue);
            }

            return updated;
        });
    };

    const handlePassengerChange = (index, field, value) => {
        setPassengerDetails((previous) => {
            const updated = [...previous];
            updated[index] = { ...updated[index], [field]: value };
            return updated;
        });
    };

    const goToPaymentStep = () => {
        if (availableSeats.length < currentPaxCount) {
            alert("Bu uçuş için yeterli boş koltuk yok.");
            return;
        }

        for (const passenger of passengerDetails) {
            if (!passenger.name.trim() || !passenger.weight) {
                alert("Lütfen yolcu isim ve kilo alanlarını boş bırakmayın!");
                return;
            }
        }

        setGeneratedTxn("TXN" + Math.floor(20260000 + Math.random() * 99999));
        setModalStep(2);
    };

    const formatCardNo = (value) => {
        return value.replace(/\s?/g, "").replace(/(\d{4})/g, "$1 ").trim().substring(0, 19);
    };

    const formatExpiry = (value) => {
        return value.replace(/\//g, "").replace(/(\d{2})/g, "$1/").trim().substring(0, 5);
    };

    const completeBookingTransaction = async () => {
        if (paymentMethod === "Credit Card") {
            if (cardNo.length < 19 || !cardName || cardExpiry.length < 5 || cardCvc.length < 3) {
                alert("Lütfen geçerli kart bilgilerini eksiksiz doldurun!");
                return;
            }
        }

        if (!selectedFlight) {
            alert("Seçili uçuş bulunamadı.");
            return;
        }

        try {
            setIsPaying(true);

            let freeSeats = availableSeats;

            if (!freeSeats || freeSeats.length === 0) {
                const seatResult = await bookingSeatService.getAvailableSeats(selectedFlight.id);
                freeSeats = normalizeAvailableSeats(seatResult);
                setAvailableSeats(freeSeats);
            }

            if (freeSeats.length < currentPaxCount) {
                alert("Bu uçuş için yeterli boş koltuk yok.");
                setIsPaying(false);
                return;
            }

            const selectedSeatNumbers = freeSeats.slice(0, currentPaxCount);

            const bookingPayload = {
                flightID: selectedFlight.id,
                passengerCount: currentPaxCount,
                seats: passengerDetails.map((passenger, index) => ({
                    seatNo: selectedSeatNumbers[index],
                    passengerFullName: passenger.name,
                    passengerWeight: Number(passenger.weight),
                    gender: passenger.gender
                }))
            };

            const bookingResult = await bookingService.create(bookingPayload);
            const createdBooking = bookingResult.booking ?? bookingResult;
            const bookingId = createdBooking.bookingID ?? createdBooking.bookingId ?? createdBooking.id;

            if (!bookingId) {
                throw new Error("Backend rezervasyon ID döndürmedi.");
            }

            const paymentPayload = {
                bookingID: bookingId,
                amount: selectedFlight.price * currentPaxCount,
                paymentMethod,
                transactionNo: generatedTxn
            };

            await paymentService.create(paymentPayload);

            const myBookings = await bookingService.getMyBookings();
            setBookings(getArray(myBookings).map(normalizeBooking));

            setIsPaying(false);
            setIsModalOpen(false);
            alert("Rezervasyon ve ödeme başarıyla tamamlandı.");
            executeSearch();
        } catch (error) {
            console.error("Rezervasyon/ödeme hatası:", error);
            console.error("Status:", error.response?.status);
            console.error("Data:", error.response?.data);
            setIsPaying(false);

            alert(
                error.response?.data?.message ||
                error.message ||
                "Rezervasyon veya ödeme sırasında hata oluştu."
            );
        }
    };

    const cancelBooking = async (bookingId) => {
        const confirmed = window.confirm("Bu rezervasyonu iptal etmek istediğinize emin misiniz?");

        if (!confirmed) return;

        try {
            await bookingService.cancel(bookingId);
            const updatedBookings = await bookingService.getMyBookings();
            setBookings(getArray(updatedBookings).map(normalizeBooking));
            alert("Rezervasyon başarıyla iptal edildi.");
        } catch (error) {
            console.error("Rezervasyon iptal hatası:", error);
            console.error("Status:", error.response?.status);
            console.error("Data:", error.response?.data);

            alert(
                error.response?.data?.message ||
                "Rezervasyon iptal edilirken hata oluştu."
            );
        }
    };

    const activeBookings = bookings.filter((booking) => isPaid(booking.bookingStatus));
    const totalRevenue = activeBookings.reduce((sum, booking) => sum + safeNumber(booking.totalPrice), 0);
    const totalSeatsSold = activeBookings.reduce((sum, booking) => sum + (booking.seats?.length ?? 0), 0);

    return (
        <div style={styles.page}>
            <style>{globalCss}</style>

            {!currentUser && (
                <div style={styles.authWrapper}>
                    <div style={styles.authCard}>
                        <div style={styles.logo}>🚁 AERO-RESERVE</div>

                        <div style={styles.authTabs}>
                            <button
                                style={authTab === "login" ? styles.activeAuthTab : styles.authTab}
                                onClick={() => setAuthTab("login")}
                            >
                                Giriş Yap
                            </button>
                            <button
                                style={authTab === "register" ? styles.activeAuthTab : styles.authTab}
                                onClick={() => setAuthTab("register")}
                            >
                                Kayıt Ol
                            </button>
                        </div>

                        {authTab === "login" && (
                            <div>
                                <FormGroup label="E-Posta Adresi">
                                    <input
                                        type="email"
                                        className="react-form-control"
                                        placeholder="E-posta adresinizi girin"
                                        value={loginEmail}
                                        onChange={(event) => setLoginEmail(event.target.value)}
                                    />
                                </FormGroup>

                                <FormGroup label="Şifre">
                                    <input
                                        type="password"
                                        className="react-form-control"
                                        placeholder="••••"
                                        value={loginPassword}
                                        onChange={(event) => setLoginPassword(event.target.value)}
                                    />
                                </FormGroup>

                                <button className="react-btn-primary" style={{ marginTop: "1rem" }} onClick={handleLogin}>
                                    Sisteme Giriş Yap
                                </button>
                            </div>
                        )}

                        {authTab === "register" && (
                            <div>
                                <FormGroup label="Ad Soyad">
                                    <input
                                        type="text"
                                        className="react-form-control"
                                        placeholder="Adınızı ve soyadınızı girin"
                                        value={regName}
                                        onChange={(event) => setRegName(event.target.value)}
                                    />
                                </FormGroup>

                                <FormGroup label="E-Posta Adresi">
                                    <input
                                        type="email"
                                        className="react-form-control"
                                        placeholder="E-posta adresiniz"
                                        value={regEmail}
                                        onChange={(event) => setRegEmail(event.target.value)}
                                    />
                                </FormGroup>

                                <FormGroup label="Telefon Numarası">
                                    <input
                                        type="tel"
                                        className="react-form-control"
                                        placeholder="5XXXXXXXXX"
                                        value={regPhone}
                                        onChange={(event) => setRegPhone(event.target.value)}
                                    />
                                </FormGroup>

                                <FormGroup label="Şifre">
                                    <input
                                        type="password"
                                        className="react-form-control"
                                        placeholder="Güvenli bir şifre girin"
                                        value={regPassword}
                                        onChange={(event) => setRegPassword(event.target.value)}
                                    />
                                </FormGroup>

                                <button className="react-btn-primary" onClick={handleRegister}>
                                    Hesap Oluştur ve Kaydet
                                </button>
                            </div>
                        )}
                    </div>
                </div>
            )}

            {currentUser && (
                <div>
                    <nav style={styles.navbar}>
                        <div style={styles.navLogo}>🚁 AERO-RESERVE</div>

                        <div style={styles.navButtons}>
                            {currentUser.role !== "Admin" && (
                                <>
                                    <button
                                        style={currentPage === "search-page" ? styles.activeNavButton : styles.navButton}
                                        onClick={() => setCurrentPage("search-page")}
                                    >
                                        Uçuş Seferleri
                                    </button>
                                    <button
                                        style={currentPage === "bookings-page" ? styles.activeNavButton : styles.navButton}
                                        onClick={() => setCurrentPage("bookings-page")}
                                    >
                                        Rezervasyonlarım
                                    </button>
                                </>
                            )}

                            {currentUser.role === "Admin" && (
                                <button
                                    style={currentPage === "admin-page" ? styles.activeNavButton : styles.navButton}
                                    onClick={() => setCurrentPage("admin-page")}
                                >
                                    Yönetim Paneli
                                </button>
                            )}
                        </div>

                        <div style={styles.userBadge}>
                            <span>{currentUser.name} {currentUser.role === "Admin" && "(Admin)"}</span>
                            <button style={styles.logoutButton} onClick={handleLogout}>Çıkış</button>
                        </div>
                    </nav>

                    <main style={styles.container}>
                        {currentPage === "search-page" && currentUser.role !== "Admin" && (
                            <section>
                                <div style={styles.searchCard}>
                                    <div style={styles.searchGrid}>
                                        <FormGroup label="Kalkış Heliportu">
                                            <select
                                                className="react-form-control"
                                                value={searchFrom}
                                                onChange={(event) => setSearchFrom(event.target.value)}
                                            >
                                                {locations.map((location) => (
                                                    <option key={location.id} value={location.id}>
                                                        {location.name} ({location.city})
                                                    </option>
                                                ))}
                                            </select>
                                        </FormGroup>

                                        <FormGroup label="Varış Heliportu">
                                            <select
                                                className="react-form-control"
                                                value={searchTo}
                                                onChange={(event) => setSearchTo(event.target.value)}
                                            >
                                                {locations.map((location) => (
                                                    <option key={location.id} value={location.id}>
                                                        {location.name} ({location.city})
                                                    </option>
                                                ))}
                                            </select>
                                        </FormGroup>

                                        <FormGroup label="Uçuş Tarihi">
                                            <input
                                                type="date"
                                                className="react-form-control"
                                                value={searchDate}
                                                onChange={(event) => setSearchDate(event.target.value)}
                                            />
                                        </FormGroup>

                                        <button className="react-btn-primary" style={{ height: "48px" }} onClick={executeSearch}>
                                            🔍 Seferleri Sorgula
                                        </button>
                                    </div>
                                </div>

                                <h2>Müsait Helikopter Uçuşları</h2>

                                <div style={styles.listGrid}>
                                    {!hasSearched && <EmptyState text="Kriterleri seçip arama yapın." />}
                                    {hasSearched && filteredFlights.length === 0 && <EmptyState text="Kriterlere uygun uçuş planı bulunamadı." />}

                                    {hasSearched && filteredFlights.map((flight) => {
                                        const fromLocation = findLocation(flight.fromLocationId);
                                        const toLocation = findLocation(flight.toLocationId);
                                        const seatCount = flight.helicopter.capacity || availableSeats.length;

                                        return (
                                            <div key={flight.id} style={styles.flightCard}>
                                                <div>
                                                    <strong>{fromLocation.code}</strong> <small>({fromLocation.city})</small>
                                                    <span> ➔ </span>
                                                    <strong>{toLocation.code}</strong> <small>({toLocation.city})</small>
                                                </div>

                                                <div>
                                                    <strong>Saat: {flight.time || "--:--"}</strong>
                                                    <br />
                                                    <small>{flight.date || "Tarih yok"}</small>
                                                </div>

                                                <div>
                                                    <small>{flight.helicopter.model}</small>
                                                    <br />
                                                    <span style={{ color: seatCount > 0 ? "#5BC0BE" : "#D90429" }}>
                                                        Kapasite: {seatCount || "-"}
                                                    </span>
                                                </div>

                                                <div style={{ textAlign: "right" }}>
                                                    <div style={styles.priceText}>₺{flight.price.toLocaleString("tr-TR")}</div>
                                                    <button
                                                        className="react-btn-primary"
                                                        style={styles.smallButton}
                                                        disabled={seatCount === 0}
                                                        onClick={() => openBookingModal(flight)}
                                                    >
                                                        Koltuk Seç
                                                    </button>
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            </section>
                        )}

                        {currentPage === "bookings-page" && currentUser.role !== "Admin" && (
                            <section>
                                <h2>Rezervasyon Geçmişiniz ve Biletleriniz</h2>

                                {bookings.length === 0 ? (
                                    <EmptyState text="Kayıtlı uçuş biletiniz bulunmuyor." />
                                ) : (
                                    bookings.map((booking) => {
                                        const flight = findFlight(booking.flightId);
                                        const fromLocation = findLocation(flight?.fromLocationId);
                                        const toLocation = findLocation(flight?.toLocationId);

                                        return (
                                            <div
                                                key={booking.bookingId}
                                                style={{
                                                    ...styles.bookingCard,
                                                    borderLeft: `4px solid ${isPaid(booking.bookingStatus) ? "#38B000" : "#D90429"}`
                                                }}
                                            >
                                                <div>
                                                    <div style={styles.bookingTitle}>
                                                        {fromLocation.city} ➔ {toLocation.city}
                                                    </div>
                                                    <div style={styles.mutedText}>
                                                        Sefer: #{flight?.id ?? booking.flightId} | Tarih: {flight?.date ?? "-"} | Metod: {booking.method || "-"} | Txn: {booking.txn || "-"}
                                                    </div>
                                                    <div style={styles.seatTags}>
                                                        {booking.seats.map((seat, index) => (
                                                            <span key={index} style={styles.seatTag}>
                                                                Koltuk {seat.seatNo}: {seat.name} ({seat.weight}kg)
                                                            </span>
                                                        ))}
                                                    </div>
                                                </div>

                                                <div style={{ textAlign: "right" }}>
                                                    <span style={{ color: isPaid(booking.bookingStatus) ? "#38B000" : "#D90429", fontWeight: 700 }}>
                                                        {String(booking.bookingStatus).toUpperCase()}
                                                    </span>
                                                    <div style={styles.bookingPrice}>₺{booking.totalPrice.toLocaleString("tr-TR")}</div>

                                                    {!isCancelled(booking.bookingStatus) && (
                                                        <button
                                                            style={styles.cancelButton}
                                                            onClick={() => cancelBooking(booking.bookingId)}
                                                        >
                                                            İptal Et
                                                        </button>
                                                    )}
                                                </div>
                                            </div>
                                        );
                                    })
                                )}
                            </section>
                        )}

                        {currentPage === "admin-page" && currentUser.role === "Admin" && (
                            <section>
                                <div style={styles.adminCards}>
                                    <div style={styles.adminCard}>
                                        <div>Toplam Brüt Ciro</div>
                                        <div style={styles.adminMetric}>₺{totalRevenue.toLocaleString("tr-TR")}</div>
                                    </div>
                                    <div style={styles.adminCard}>
                                        <div>Satılan Toplam Koltuk</div>
                                        <div style={styles.adminMetric}>{totalSeatsSold} Koltuk</div>
                                    </div>
                                </div>

                                <h2>Sistem Genelindeki İşlemler</h2>
                                {bookings.length === 0 ? (
                                    <EmptyState text="Admin için listelenecek rezervasyon bulunmuyor." />
                                ) : (
                                    <div style={styles.tableWrapper}>
                                        <table style={styles.table}>
                                            <thead>
                                                <tr style={styles.tableHeadRow}>
                                                    <th style={styles.th}>Rezervasyon ID</th>
                                                    <th style={styles.th}>Müşteri</th>
                                                    <th style={styles.th}>Sefer</th>
                                                    <th style={styles.th}>Koltuklar</th>
                                                    <th style={styles.th}>Ödeme</th>
                                                    <th style={styles.th}>Tutar</th>
                                                    <th style={styles.th}>Durum</th>
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {bookings.map((booking) => {
                                                    const flight = findFlight(booking.flightId);
                                                    return (
                                                        <tr key={booking.bookingId} style={styles.tr}>
                                                            <td style={styles.td}>#REZ-{booking.bookingId}</td>
                                                            <td style={styles.td}>{booking.userFullName}</td>
                                                            <td style={styles.td}>#{flight?.id ?? booking.flightId}</td>
                                                            <td style={styles.td}>{booking.seats.map((seat) => seat.seatNo).join(", ")}</td>
                                                            <td style={styles.td}>{booking.method}</td>
                                                            <td style={styles.td}>₺{booking.totalPrice.toLocaleString("tr-TR")}</td>
                                                            <td style={styles.td}>{booking.bookingStatus}</td>
                                                        </tr>
                                                    );
                                                })}
                                            </tbody>
                                        </table>
                                    </div>
                                )}
                            </section>
                        )}
                    </main>
                </div>
            )}

            {isModalOpen && selectedFlight && (
                <div style={styles.modalOverlay}>
                    <div style={styles.modalCard}>
                        <div style={styles.modalHeader}>
                            <h3 style={{ margin: 0, color: "#6FFFE9" }}>
                                {modalStep === 1 ? "1. Adım: Yolcu Koltuk Bilgileri" : "2. Adım: Güvenli Ödeme"}
                            </h3>
                            <button style={styles.closeButton} onClick={() => setIsModalOpen(false)}>
                                &times;
                            </button>
                        </div>

                        <div style={styles.modalBody}>
                            {modalStep === 1 && (
                                <div>
                                    <div style={styles.paxCounter}>
                                        <span style={{ fontWeight: 600, flexGrow: 1 }}>Yolcu / Koltuk Sayısı:</span>
                                        <button style={styles.counterButton} onClick={() => updatePaxCount(-1)}>-</button>
                                        <span style={styles.counterValue}>{currentPaxCount}</span>
                                        <button style={styles.counterButton} onClick={() => updatePaxCount(1)}>+</button>
                                    </div>

                                    {passengerDetails.map((passenger, index) => (
                                        <div key={index} style={styles.passengerCard}>
                                            <div style={styles.passengerHeader}>
                                                <strong>Yolcu #{index + 1}</strong>
                                                <span>
                                                    Koltuk: <strong style={{ color: "#E8B86D" }}>{availableSeats[index] ?? "-"}</strong>
                                                </span>
                                            </div>

                                            <div style={styles.passengerGrid}>
                                                <FormGroup label="Ad Soyad">
                                                    <input
                                                        type="text"
                                                        className="react-form-control"
                                                        value={passenger.name}
                                                        onChange={(event) => handlePassengerChange(index, "name", event.target.value)}
                                                    />
                                                </FormGroup>

                                                <FormGroup label="Kilo (kg)">
                                                    <input
                                                        type="number"
                                                        className="react-form-control"
                                                        value={passenger.weight}
                                                        onChange={(event) => handlePassengerChange(index, "weight", event.target.value)}
                                                    />
                                                </FormGroup>

                                                <FormGroup label="Cinsiyet">
                                                    <select
                                                        className="react-form-control"
                                                        value={passenger.gender}
                                                        onChange={(event) => handlePassengerChange(index, "gender", event.target.value)}
                                                    >
                                                        <option value="Female">Kadın</option>
                                                        <option value="Male">Erkek</option>
                                                    </select>
                                                </FormGroup>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}

                            {modalStep === 2 && (
                                <div style={styles.paymentGrid}>
                                    <div>
                                        <FormGroup label="Ödeme Yöntemi Seçin">
                                            <select
                                                className="react-form-control"
                                                value={paymentMethod}
                                                onChange={(event) => setPaymentMethod(event.target.value)}
                                            >
                                                <option value="Credit Card">💳 Kredi Kartı / Banka Kartı</option>
                                                <option value="Bank Transfer">🏦 Banka Havalesi / EFT</option>
                                                <option value="Cash">💵 Ofiste Nakit Ödeme</option>
                                            </select>
                                        </FormGroup>

                                        {paymentMethod === "Credit Card" && (
                                            <div style={styles.cardForm}>
                                                <FormGroup label="Kart Üzerindeki İsim">
                                                    <input
                                                        type="text"
                                                        className="react-form-control"
                                                        placeholder="AYŞE YILMAZ"
                                                        value={cardName}
                                                        onChange={(event) => setCardName(event.target.value.toUpperCase())}
                                                    />
                                                </FormGroup>

                                                <FormGroup label="Kart Numarası">
                                                    <input
                                                        type="text"
                                                        className="react-form-control"
                                                        placeholder="0000 0000 0000 0000"
                                                        value={cardNo}
                                                        onChange={(event) => setCardNo(formatCardNo(event.target.value))}
                                                    />
                                                </FormGroup>

                                                <div style={styles.twoColumnGrid}>
                                                    <FormGroup label="Son Kullanma">
                                                        <input
                                                            type="text"
                                                            className="react-form-control"
                                                            placeholder="AA/YY"
                                                            value={cardExpiry}
                                                            onChange={(event) => setCardExpiry(formatExpiry(event.target.value))}
                                                        />
                                                    </FormGroup>

                                                    <FormGroup label="CVC / CVV">
                                                        <input
                                                            type="password"
                                                            className="react-form-control"
                                                            placeholder="***"
                                                            maxLength="3"
                                                            value={cardCvc}
                                                            onChange={(event) => setCardCvc(event.target.value.replace(/\D/g, ""))}
                                                        />
                                                    </FormGroup>
                                                </div>
                                            </div>
                                        )}

                                        {paymentMethod === "Bank Transfer" && (
                                            <div style={styles.infoBox}>
                                                <strong style={{ color: "#E8B86D" }}>AeroReserve Havacılık A.Ş.</strong>
                                                <div>Ziraat Bankası TR-92 0001 0009 9012 3456 7890 01</div>
                                                <div style={styles.mutedText}>Açıklama: {generatedTxn}</div>
                                            </div>
                                        )}

                                        {paymentMethod === "Cash" && (
                                            <div style={styles.infoBox}>
                                                Ofiste nakit ödeme seçildi. Rezervasyon ödeme kaydı backend tarafında oluşturulacaktır.
                                            </div>
                                        )}
                                    </div>

                                    <div>
                                        <div style={styles.virtualCard}>
                                            <div style={styles.cardTop}>
                                                <span>PREMIUM PASS</span>
                                                <span>💳</span>
                                            </div>
                                            <div style={styles.cardNumber}>{cardNo || "•••• •••• •••• ••••"}</div>
                                            <div style={styles.cardBottom}>
                                                <div>
                                                    <small>KART SAHİBİ</small>
                                                    <div>{cardName || "AD SOYAD"}</div>
                                                </div>
                                                <div>
                                                    <small>SKT</small>
                                                    <div>{cardExpiry || "AA/YY"}</div>
                                                </div>
                                            </div>
                                        </div>

                                        <div style={styles.summaryBox}>
                                            <div style={styles.summaryRow}>
                                                <span>Tarife Bedeli ({currentPaxCount} Bilet):</span>
                                                <strong>₺{(selectedFlight.price * currentPaxCount).toLocaleString("tr-TR")}</strong>
                                            </div>
                                            <div style={styles.summaryRow}>
                                                <span>İşlem No:</span>
                                                <strong style={{ color: "#6FFFE9" }}>{generatedTxn}</strong>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            )}
                        </div>

                        <div style={styles.modalFooter}>
                            <div>
                                <span style={styles.mutedText}>MUTABAKAT TUTARI</span>
                                <div style={styles.footerPrice}>₺{(selectedFlight.price * currentPaxCount).toLocaleString("tr-TR")}</div>
                            </div>

                            <div>
                                {modalStep === 1 ? (
                                    <button className="react-btn-primary" style={{ width: "auto" }} onClick={goToPaymentStep}>
                                        Ödeme Adımına Geç &rarr;
                                    </button>
                                ) : (
                                    <div style={styles.footerActions}>
                                        <button style={styles.backButton} disabled={isPaying} onClick={() => setModalStep(1)}>
                                            &larr; Geri Dön
                                        </button>
                                        <button className="react-btn-primary" style={{ width: "auto" }} disabled={isPaying} onClick={completeBookingTransaction}>
                                            {isPaying ? "🔄 SQL İşlemi Doğrulanıyor..." : "Ödemeyi Güvenli Tamamla"}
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

function FormGroup({ label, children }) {
    return (
        <div style={{ display: "flex", flexDirection: "column", gap: "8px", textAlign: "left", marginBottom: "1rem" }}>
            <label style={{ fontSize: "12px", color: "#9EAAB6", textTransform: "uppercase" }}>{label}</label>
            {children}
        </div>
    );
}

function EmptyState({ text }) {
    return (
        <div style={{ textAlign: "center", padding: "3rem", color: "#9EAAB6", fontStyle: "italic" }}>
            {text}
        </div>
    );
}

const globalCss = `
    :root {
        --cyan-accent: #5BC0BE;
        --cyan-glow: #6FFFE9;
        --gold: #E8B86D;
        --text-muted: #9EAAB6;
        --danger: #D90429;
    }

    * {
        box-sizing: border-box;
    }

    .react-form-control {
        background: #0B132B;
        border: 1px solid rgba(91, 192, 190, 0.2);
        color: #F4F6F9;
        padding: 0.8rem 1rem;
        border-radius: 6px;
        font-size: 15px;
        outline: none;
        width: 100%;
        transition: all 0.3s;
    }

    .react-form-control:focus {
        border-color: #6FFFE9;
        box-shadow: 0 0 8px rgba(111, 255, 233, 0.2);
    }

    .react-btn-primary {
        background: linear-gradient(135deg, #5BC0BE, #4ea8a6);
        color: #0B132B;
        border: none;
        padding: 0.8rem 1.5rem;
        font-size: 15px;
        font-weight: 700;
        border-radius: 6px;
        cursor: pointer;
        transition: all 0.3s;
        width: 100%;
    }

    .react-btn-primary:hover {
        transform: translateY(-2px);
        box-shadow: 0 5px 15px rgba(91, 192, 190, 0.4);
    }

    .react-btn-primary:disabled {
        background: #3A506B;
        color: #9EAAB6;
        cursor: not-allowed;
        transform: none;
        box-shadow: none;
    }
`;

const styles = {
    page: {
        backgroundColor: "#0B132B",
        backgroundImage: "radial-gradient(circle at 50% 10%, #1c2e4a 0%, #0b132b 70%)",
        color: "#F4F6F9",
        minHeight: "100vh",
        fontFamily: "'Segoe UI', Tahoma, Geneva, Verdana, sans-serif",
        margin: 0,
        padding: 0
    },
    authWrapper: {
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        minHeight: "100vh",
        padding: "1rem"
    },
    authCard: {
        background: "rgba(28, 37, 65, 0.65)",
        border: "1px solid rgba(91, 192, 190, 0.2)",
        borderRadius: "12px",
        padding: "2.5rem",
        width: "100%",
        maxWidth: "440px",
        backdropFilter: "blur(10px)",
        boxShadow: "0 10px 30px rgba(0,0,0,0.5)",
        textAlign: "center"
    },
    logo: {
        fontSize: "24px",
        fontWeight: 700,
        color: "#6FFFE9",
        marginBottom: "1rem"
    },
    authTabs: {
        display: "flex",
        borderBottom: "2px solid rgba(91, 192, 190, 0.2)",
        marginBottom: "1.5rem"
    },
    authTab: {
        flex: 1,
        background: "transparent",
        border: "none",
        color: "#9EAAB6",
        padding: "0.75rem",
        fontSize: "15px",
        fontWeight: 600,
        cursor: "pointer"
    },
    activeAuthTab: {
        flex: 1,
        background: "transparent",
        border: "none",
        color: "#6FFFE9",
        borderBottom: "2px solid #6FFFE9",
        padding: "0.75rem",
        fontSize: "15px",
        fontWeight: 600,
        cursor: "pointer",
        marginBottom: "-2px"
    },
    navbar: {
        background: "rgba(11, 19, 43, 0.85)",
        backdropFilter: "blur(12px)",
        borderBottom: "1px solid rgba(91, 192, 190, 0.2)",
        padding: "0 2rem",
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        minHeight: "70px",
        position: "sticky",
        top: 0,
        zIndex: 100,
        gap: "1rem",
        flexWrap: "wrap"
    },
    navLogo: {
        fontSize: "20px",
        fontWeight: 700,
        color: "#6FFFE9"
    },
    navButtons: {
        display: "flex",
        gap: "8px"
    },
    navButton: {
        background: "transparent",
        border: "none",
        color: "#9EAAB6",
        padding: "0.6rem 1.2rem",
        fontSize: "14px",
        fontWeight: 600,
        cursor: "pointer",
        borderRadius: "6px"
    },
    activeNavButton: {
        background: "#5BC0BE",
        border: "none",
        color: "#0B132B",
        padding: "0.6rem 1.2rem",
        fontSize: "14px",
        fontWeight: 600,
        cursor: "pointer",
        borderRadius: "6px"
    },
    userBadge: {
        display: "flex",
        alignItems: "center",
        gap: "10px",
        fontSize: "14px",
        background: "#1C2541",
        padding: "0.5rem 1rem",
        borderRadius: "30px",
        border: "1px solid rgba(91, 192, 190, 0.2)"
    },
    logoutButton: {
        background: "transparent",
        border: "none",
        color: "#D90429",
        cursor: "pointer",
        textDecoration: "underline"
    },
    container: {
        maxWidth: "1200px",
        margin: "2rem auto",
        padding: "0 1.5rem"
    },
    searchCard: {
        background: "rgba(28, 37, 65, 0.65)",
        border: "1px solid rgba(91, 192, 190, 0.2)",
        borderRadius: "12px",
        padding: "2rem",
        marginBottom: "2rem"
    },
    searchGrid: {
        display: "grid",
        gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
        gap: "1.5rem",
        alignItems: "flex-end"
    },
    listGrid: {
        display: "grid",
        gridTemplateColumns: "1fr",
        gap: "1.2rem"
    },
    flightCard: {
        background: "rgba(28, 37, 65, 0.65)",
        border: "1px solid rgba(91, 192, 190, 0.2)",
        borderRadius: "10px",
        padding: "1.5rem",
        display: "grid",
        gridTemplateColumns: "2fr 1.5fr 1fr 1fr",
        alignItems: "center",
        gap: "1.5rem"
    },
    priceText: {
        fontSize: "22px",
        fontWeight: 700,
        color: "#E8B86D"
    },
    smallButton: {
        padding: "4px 10px",
        fontSize: "12px",
        marginTop: "5px"
    },
    bookingCard: {
        background: "rgba(28, 37, 65, 0.65)",
        borderRadius: "0 8px 8px 0",
        padding: "1.5rem",
        marginBottom: "1rem",
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        gap: "1rem"
    },
    bookingTitle: {
        fontSize: "18px",
        fontWeight: 700
    },
    mutedText: {
        fontSize: "13px",
        color: "#9EAAB6"
    },
    seatTags: {
        display: "flex",
        gap: "6px",
        marginTop: "8px",
        flexWrap: "wrap"
    },
    seatTag: {
        background: "rgba(255,255,255,0.05)",
        padding: "2px 8px",
        borderRadius: "4px",
        fontSize: "11px"
    },
    bookingPrice: {
        color: "#E8B86D",
        fontWeight: 700
    },
    cancelButton: {
        background: "transparent",
        border: "1px solid #D90429",
        color: "#D90429",
        padding: "2px 8px",
        fontSize: "12px",
        marginTop: "5px",
        cursor: "pointer"
    },
    adminCards: {
        display: "grid",
        gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
        gap: "1.5rem",
        marginBottom: "2rem"
    },
    adminCard: {
        background: "rgba(28, 37, 65, 0.65)",
        padding: "1.5rem",
        textAlign: "center",
        borderRadius: "8px"
    },
    adminMetric: {
        fontSize: "28px",
        fontWeight: 700,
        color: "#6FFFE9"
    },
    tableWrapper: {
        overflowX: "auto",
        background: "rgba(28, 37, 65, 0.65)",
        borderRadius: "8px"
    },
    table: {
        width: "100%",
        borderCollapse: "collapse",
        textAlign: "left"
    },
    tableHeadRow: {
        background: "rgba(11, 19, 43, 0.6)",
        color: "#5BC0BE"
    },
    th: {
        padding: "1rem"
    },
    td: {
        padding: "1rem"
    },
    tr: {
        borderBottom: "1px solid rgba(255,255,255,0.05)"
    },
    modalOverlay: {
        position: "fixed",
        inset: 0,
        background: "rgba(11, 19, 43, 0.85)",
        backdropFilter: "blur(8px)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        zIndex: 1000,
        padding: "1rem"
    },
    modalCard: {
        background: "#1C2541",
        border: "1px solid rgba(91, 192, 190, 0.2)",
        borderRadius: "12px",
        width: "100%",
        maxWidth: "780px",
        maxHeight: "90vh",
        display: "flex",
        flexDirection: "column"
    },
    modalHeader: {
        padding: "1.2rem 1.5rem",
        borderBottom: "1px solid rgba(255,255,255,0.08)",
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between"
    },
    closeButton: {
        background: "transparent",
        border: "none",
        color: "#9EAAB6",
        fontSize: "24px",
        cursor: "pointer"
    },
    modalBody: {
        padding: "1.5rem",
        overflowY: "auto",
        flexGrow: 1
    },
    paxCounter: {
        display: "flex",
        alignItems: "center",
        gap: "15px",
        marginBottom: "1.5rem",
        background: "rgba(0,0,0,0.2)",
        padding: "0.8rem 1rem",
        borderRadius: "6px"
    },
    counterButton: {
        background: "#3A506B",
        color: "white",
        border: "none",
        width: "32px",
        height: "32px",
        borderRadius: "4px",
        cursor: "pointer"
    },
    counterValue: {
        fontSize: "18px",
        fontWeight: 700,
        width: "20px",
        textAlign: "center"
    },
    passengerCard: {
        background: "rgba(255,255,255,0.02)",
        border: "1px solid rgba(91, 192, 190, 0.1)",
        padding: "1rem",
        borderRadius: "6px",
        marginBottom: "1rem"
    },
    passengerHeader: {
        display: "flex",
        justifyContent: "space-between",
        marginBottom: "12px",
        fontSize: "12px",
        color: "#6FFFE9"
    },
    passengerGrid: {
        display: "grid",
        gridTemplateColumns: "2fr 1fr 1fr",
        gap: "10px"
    },
    paymentGrid: {
        display: "grid",
        gridTemplateColumns: "1fr 1fr",
        gap: "2rem"
    },
    cardForm: {
        display: "flex",
        flexDirection: "column",
        gap: "4px"
    },
    twoColumnGrid: {
        display: "grid",
        gridTemplateColumns: "1fr 1fr",
        gap: "10px"
    },
    infoBox: {
        background: "rgba(0,0,0,0.2)",
        padding: "1rem",
        borderRadius: "8px",
        border: "1px dashed rgba(91, 192, 190, 0.3)",
        fontSize: "13px",
        lineHeight: 1.6
    },
    virtualCard: {
        background: "linear-gradient(135deg, #1f3c6d 0%, #111b33 100%)",
        border: "1px solid rgba(255,255,255,0.1)",
        borderRadius: "14px",
        padding: "1.2rem",
        boxShadow: "0 8px 20px rgba(0,0,0,0.4)",
        minHeight: "160px",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between"
    },
    cardTop: {
        display: "flex",
        justifyContent: "space-between",
        color: "#6FFFE9",
        fontSize: "12px",
        fontWeight: "bold",
        letterSpacing: "1px"
    },
    cardNumber: {
        fontSize: "20px",
        letterSpacing: "3px",
        margin: "1.5rem 0",
        fontFamily: "monospace",
        color: "#F4F6F9"
    },
    cardBottom: {
        display: "flex",
        justifyContent: "space-between",
        fontSize: "11px",
        textTransform: "uppercase",
        color: "#9EAAB6"
    },
    summaryBox: {
        background: "rgba(0,0,0,0.15)",
        padding: "1rem",
        borderRadius: "8px",
        fontSize: "13px",
        display: "flex",
        flexDirection: "column",
        gap: "6px",
        border: "1px solid rgba(255,255,255,0.05)",
        marginTop: "1rem"
    },
    summaryRow: {
        display: "flex",
        justifyContent: "space-between",
        gap: "1rem"
    },
    modalFooter: {
        padding: "1rem 1.5rem",
        borderTop: "1px solid rgba(255,255,255,0.08)",
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        background: "rgba(11,19,43,0.4)",
        gap: "1rem"
    },
    footerPrice: {
        fontSize: "24px",
        fontWeight: 700,
        color: "#E8B86D"
    },
    footerActions: {
        display: "flex",
        gap: "12px",
        alignItems: "center"
    },
    backButton: {
        color: "white",
        background: "transparent",
        border: "none",
        cursor: "pointer",
        fontSize: "14px"
    }
};