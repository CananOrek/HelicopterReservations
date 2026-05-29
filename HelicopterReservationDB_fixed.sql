USE master;
GO

IF DB_ID(N'HelicopterReservationDB') IS NOT NULL
BEGIN
    ALTER DATABASE HelicopterReservationDB SET SINGLE_USER WITH ROLLBACK IMMEDIATE;
    DROP DATABASE HelicopterReservationDB;
END;
GO

CREATE DATABASE HelicopterReservationDB;
GO

USE HelicopterReservationDB;
GO

/* =========================
   TABLES
   ========================= */

CREATE TABLE Roles (
    RoleID INT IDENTITY(1,1) PRIMARY KEY,
    RoleName NVARCHAR(50) NOT NULL UNIQUE
);
GO

CREATE TABLE Users (
    UserID INT IDENTITY(1,1) PRIMARY KEY,
    FullName NVARCHAR(100) NOT NULL,
    Email VARCHAR(100) NOT NULL UNIQUE,
    Phone VARCHAR(20) NOT NULL UNIQUE,
    PasswordHash VARCHAR(255) NOT NULL,
    RoleID INT NOT NULL,
    IsActive BIT NOT NULL DEFAULT 1,
    CreatedDate DATETIME NOT NULL DEFAULT GETDATE(),

    CONSTRAINT FK_Users_Roles
        FOREIGN KEY (RoleID) REFERENCES Roles(RoleID)
);
GO

CREATE TABLE Helicopters (
    HelicopterID INT IDENTITY(1,1) PRIMARY KEY,
    Model NVARCHAR(100) NOT NULL,
    Capacity INT NOT NULL,
    RegistrationNo VARCHAR(30) NOT NULL UNIQUE,
    IsActive BIT NOT NULL DEFAULT 1,

    CONSTRAINT CHK_Helicopters_Capacity
        CHECK (Capacity > 0)
);
GO

CREATE TABLE Locations (
    LocationID INT IDENTITY(1,1) PRIMARY KEY,
    LocationName NVARCHAR(100) NOT NULL,
    City NVARCHAR(50) NOT NULL,
    Country NVARCHAR(50) NOT NULL DEFAULT N'Turkey',
    IsActive BIT NOT NULL DEFAULT 1
);
GO

CREATE TABLE Routes (
    RouteID INT IDENTITY(1,1) PRIMARY KEY,
    FromLocationID INT NOT NULL,
    ToLocationID INT NOT NULL,
    DistanceKM DECIMAL(6,2) NOT NULL,
    EstimatedMinutes INT NOT NULL,
    BasePrice DECIMAL(10,2) NOT NULL,
    IsActive BIT NOT NULL DEFAULT 1,

    CONSTRAINT FK_Routes_FromLocation
        FOREIGN KEY (FromLocationID) REFERENCES Locations(LocationID),

    CONSTRAINT FK_Routes_ToLocation
        FOREIGN KEY (ToLocationID) REFERENCES Locations(LocationID),

    CONSTRAINT CHK_Routes_Distance
        CHECK (DistanceKM > 0),

    CONSTRAINT CHK_Routes_Minutes
        CHECK (EstimatedMinutes > 0),

    CONSTRAINT CHK_Routes_Price
        CHECK (BasePrice > 0),

    CONSTRAINT CHK_Routes_DifferentLocations
        CHECK (FromLocationID <> ToLocationID)
);
GO

CREATE TABLE Flights (
    FlightID INT IDENTITY(1,1) PRIMARY KEY,
    RouteID INT NOT NULL,
    HelicopterID INT NOT NULL,
    FlightDate DATE NOT NULL,
    DepartureTime TIME NOT NULL,
    ArrivalTime TIME NOT NULL,
    Price DECIMAL(10,2) NOT NULL,
    FlightStatus NVARCHAR(20) NOT NULL DEFAULT N'Scheduled',
    CreatedDate DATETIME NOT NULL DEFAULT GETDATE(),

    CONSTRAINT FK_Flights_Routes
        FOREIGN KEY (RouteID) REFERENCES Routes(RouteID),

    CONSTRAINT FK_Flights_Helicopters
        FOREIGN KEY (HelicopterID) REFERENCES Helicopters(HelicopterID),

    CONSTRAINT CHK_Flights_Price
        CHECK (Price > 0),

    CONSTRAINT CHK_Flights_Status
        CHECK (FlightStatus IN (N'Scheduled', N'Completed', N'Cancelled'))
);
GO

CREATE TABLE Bookings (
    BookingID INT IDENTITY(1,1) PRIMARY KEY,
    UserID INT NOT NULL,
    FlightID INT NOT NULL,
    BookingDate DATETIME NOT NULL DEFAULT GETDATE(),
    PassengerCount INT NOT NULL,
    TotalPrice DECIMAL(10,2) NOT NULL,
    BookingStatus NVARCHAR(20) NOT NULL DEFAULT N'Pending',

    CONSTRAINT FK_Bookings_Users
        FOREIGN KEY (UserID) REFERENCES Users(UserID),

    CONSTRAINT FK_Bookings_Flights
        FOREIGN KEY (FlightID) REFERENCES Flights(FlightID),

    CONSTRAINT CHK_Bookings_PassengerCount
        CHECK (PassengerCount > 0),

    CONSTRAINT CHK_Bookings_TotalPrice
        CHECK (TotalPrice >= 0),

    CONSTRAINT CHK_Bookings_Status
        CHECK (BookingStatus IN (N'Pending', N'Paid', N'Cancelled'))
);
GO

CREATE TABLE BookingSeats (
    BookingSeatID INT IDENTITY(1,1) PRIMARY KEY,
    BookingID INT NOT NULL,
    SeatNo INT NOT NULL,
    PassengerFullName NVARCHAR(100) NOT NULL,
    PassengerWeight DECIMAL(5,2) NOT NULL,
    Gender NVARCHAR(10) NOT NULL,

    CONSTRAINT FK_BookingSeats_Bookings
        FOREIGN KEY (BookingID) REFERENCES Bookings(BookingID),

    CONSTRAINT CHK_BookingSeats_SeatNo
        CHECK (SeatNo > 0),

    CONSTRAINT CHK_BookingSeats_Weight
        CHECK (PassengerWeight > 0),

    CONSTRAINT CHK_BookingSeats_Gender
        CHECK (Gender IN (N'Male', N'Female')),

    CONSTRAINT UQ_Booking_Seat
        UNIQUE (BookingID, SeatNo)
);
GO

CREATE TABLE Payments (
    PaymentID INT IDENTITY(1,1) PRIMARY KEY,
    BookingID INT NOT NULL,
    Amount DECIMAL(10,2) NOT NULL,
    PaymentMethod NVARCHAR(30) NOT NULL,
    TransactionNo VARCHAR(100) NOT NULL UNIQUE,
    PaymentStatus NVARCHAR(20) NOT NULL DEFAULT N'Pending',
    PaymentDate DATETIME NOT NULL DEFAULT GETDATE(),

    CONSTRAINT FK_Payments_Bookings
        FOREIGN KEY (BookingID) REFERENCES Bookings(BookingID),

    CONSTRAINT CHK_Payments_Amount
        CHECK (Amount > 0),

    CONSTRAINT CHK_Payments_Method
        CHECK (PaymentMethod IN (N'Credit Card', N'Bank Transfer', N'Cash')),

    CONSTRAINT CHK_Payments_Status
        CHECK (PaymentStatus IN (N'Pending', N'Completed', N'Failed'))
);
GO

/* =========================
   TRIGGERS
   ========================= */

CREATE TRIGGER TR_CheckSeatAvailability
ON BookingSeats
INSTEAD OF INSERT
AS
BEGIN
    SET NOCOUNT ON;

    -- Aynı insert içinde aynı uçuş için aynı koltuk iki kez girilmiş mi?
    IF EXISTS (
        SELECT 1
        FROM inserted I
        INNER JOIN Bookings B ON I.BookingID = B.BookingID
        GROUP BY B.FlightID, I.SeatNo
        HAVING COUNT(*) > 1
    )
    BEGIN
        RAISERROR(N'Aynı uçuş için aynı koltuk aynı işlem içinde birden fazla girilemez.', 16, 1);
        RETURN;
    END;

    -- Aynı uçuşta aynı koltuk daha önce alınmış mı?
    IF EXISTS (
        SELECT 1
        FROM inserted I
        INNER JOIN Bookings NewBooking ON I.BookingID = NewBooking.BookingID
        INNER JOIN Bookings ExistingBooking ON ExistingBooking.FlightID = NewBooking.FlightID
        INNER JOIN BookingSeats BS ON BS.BookingID = ExistingBooking.BookingID
        WHERE BS.SeatNo = I.SeatNo
          AND ExistingBooking.BookingStatus <> N'Cancelled'
    )
    BEGIN
        RAISERROR(N'Bu koltuk bu uçuş için zaten rezerve edilmiş.', 16, 1);
        RETURN;
    END;

    -- Girilen koltuk numarası helikopter kapasitesini aşıyor mu?
    IF EXISTS (
        SELECT 1
        FROM inserted I
        INNER JOIN Bookings B ON I.BookingID = B.BookingID
        INNER JOIN Flights F ON B.FlightID = F.FlightID
        INNER JOIN Helicopters H ON F.HelicopterID = H.HelicopterID
        WHERE I.SeatNo > H.Capacity
    )
    BEGIN
        RAISERROR(N'Koltuk numarası helikopter kapasitesini aşamaz.', 16, 1);
        RETURN;
    END;

    INSERT INTO BookingSeats
    (
        BookingID,
        SeatNo,
        PassengerFullName,
        PassengerWeight,
        Gender
    )
    SELECT
        BookingID,
        SeatNo,
        PassengerFullName,
        PassengerWeight,
        Gender
    FROM inserted;
END;
GO

CREATE TRIGGER TR_PaymentCompleted
ON Payments
AFTER INSERT, UPDATE
AS
BEGIN
    SET NOCOUNT ON;

    UPDATE B
    SET B.BookingStatus = N'Paid'
    FROM Bookings B
    INNER JOIN inserted I ON B.BookingID = I.BookingID
    WHERE I.PaymentStatus = N'Completed';
END;
GO

/* =========================
   PROCEDURES
   ========================= */

CREATE PROCEDURE sp_CreateBooking
(
    @UserID INT,
    @FlightID INT,
    @PassengerCount INT
)
AS
BEGIN
    SET NOCOUNT ON;

    DECLARE @FlightPrice DECIMAL(10,2);
    DECLARE @TotalPrice DECIMAL(10,2);
    DECLARE @Capacity INT;
    DECLARE @ReservedSeats INT;

    IF NOT EXISTS (SELECT 1 FROM Users WHERE UserID = @UserID AND IsActive = 1)
    BEGIN
        RAISERROR(N'Geçerli ve aktif bir kullanıcı bulunamadı.', 16, 1);
        RETURN;
    END;

    IF @PassengerCount IS NULL OR @PassengerCount <= 0
    BEGIN
        RAISERROR(N'Yolcu sayısı 0’dan büyük olmalıdır.', 16, 1);
        RETURN;
    END;

    SELECT
        @FlightPrice = F.Price,
        @Capacity = H.Capacity
    FROM Flights F
    INNER JOIN Helicopters H ON F.HelicopterID = H.HelicopterID
    WHERE F.FlightID = @FlightID
      AND F.FlightStatus = N'Scheduled';

    IF @FlightPrice IS NULL OR @Capacity IS NULL
    BEGIN
        RAISERROR(N'Geçerli ve planlanmış bir uçuş bulunamadı.', 16, 1);
        RETURN;
    END;

    SELECT @ReservedSeats = ISNULL(SUM(PassengerCount), 0)
    FROM Bookings
    WHERE FlightID = @FlightID
      AND BookingStatus <> N'Cancelled';

    IF (@ReservedSeats + @PassengerCount) > @Capacity
    BEGIN
        RAISERROR(N'Helikopter kapasitesi aşıldı.', 16, 1);
        RETURN;
    END;

    SET @TotalPrice = @FlightPrice * @PassengerCount;

    INSERT INTO Bookings
    (
        UserID,
        FlightID,
        PassengerCount,
        TotalPrice,
        BookingStatus
    )
    VALUES
    (
        @UserID,
        @FlightID,
        @PassengerCount,
        @TotalPrice,
        N'Pending'
    );

    SELECT
        SCOPE_IDENTITY() AS NewBookingID,
        @TotalPrice AS TotalPrice,
        N'Booking created successfully' AS Message;
END;
GO

CREATE PROCEDURE sp_SearchFlights
(
    @FromLocationID INT,
    @ToLocationID INT,
    @FlightDate DATE
)
AS
BEGIN
    SET NOCOUNT ON;

    SELECT
        F.FlightID,
        L1.LocationName AS FromLocation,
        L2.LocationName AS ToLocation,
        F.FlightDate,
        F.DepartureTime,
        F.ArrivalTime,
        H.Model AS HelicopterModel,
        F.Price,
        H.Capacity,
        (
            H.Capacity -
            ISNULL(
                (
                    SELECT SUM(B.PassengerCount)
                    FROM Bookings B
                    WHERE B.FlightID = F.FlightID
                      AND B.BookingStatus <> N'Cancelled'
                ),
                0
            )
        ) AS AvailableSeats
    FROM Flights F
    INNER JOIN Routes R ON F.RouteID = R.RouteID
    INNER JOIN Locations L1 ON R.FromLocationID = L1.LocationID
    INNER JOIN Locations L2 ON R.ToLocationID = L2.LocationID
    INNER JOIN Helicopters H ON F.HelicopterID = H.HelicopterID
    WHERE R.FromLocationID = @FromLocationID
      AND R.ToLocationID = @ToLocationID
      AND F.FlightDate = @FlightDate
      AND F.FlightStatus = N'Scheduled';
END;
GO

CREATE PROCEDURE sp_GetAvailableSeats
(
    @FlightID INT
)
AS
BEGIN
    SET NOCOUNT ON;

    DECLARE @Capacity INT;

    SELECT @Capacity = H.Capacity
    FROM Flights F
    INNER JOIN Helicopters H ON F.HelicopterID = H.HelicopterID
    WHERE F.FlightID = @FlightID;

    IF @Capacity IS NULL
    BEGIN
        RAISERROR(N'Uçuş bulunamadı.', 16, 1);
        RETURN;
    END;

    ;WITH Numbers AS
    (
        SELECT 1 AS SeatNo
        UNION ALL
        SELECT SeatNo + 1
        FROM Numbers
        WHERE SeatNo < @Capacity
    )
    SELECT N.SeatNo
    FROM Numbers N
    WHERE N.SeatNo NOT IN
    (
        SELECT BS.SeatNo
        FROM BookingSeats BS
        INNER JOIN Bookings B ON BS.BookingID = B.BookingID
        WHERE B.FlightID = @FlightID
          AND B.BookingStatus <> N'Cancelled'
    )
    OPTION (MAXRECURSION 100);
END;
GO

/* =========================
   SEED DATA
   ========================= */

INSERT INTO Roles (RoleName)
VALUES
(N'Admin'),
(N'Customer'),
(N'Agent'),
(N'Company');
GO

INSERT INTO Users
(FullName, Email, Phone, PasswordHash, RoleID)
VALUES
(N'Ayşe Yılmaz', 'ayse@gmail.com', '5551112233', '1234', 2),
(N'Admin User', 'admin@gmail.com', '5559998877', '5678', 1);
GO

INSERT INTO Helicopters
(Model, Capacity, RegistrationNo)
VALUES
(N'Airbus H125', 6, 'TC-H001'),
(N'Bell 429', 7, 'TC-H002'),
(N'Leonardo AW109', 6, 'TC-H003');
GO

INSERT INTO Locations
(LocationName, City)
VALUES
(N'İstanbul Heliport', N'İstanbul'),
(N'Bodrum Marina Pad', N'Muğla'),
(N'Antalya VIP Port', N'Antalya'),
(N'Cappadocia Helipad', N'Nevşehir'),
(N'İzmir Executive Pad', N'İzmir');
GO

INSERT INTO Routes
(FromLocationID, ToLocationID, DistanceKM, EstimatedMinutes, BasePrice)
VALUES
(1, 2, 460.50, 90, 15000),
(2, 3, 290.00, 60, 12000),
(1, 3, 700.00, 120, 22000),
(3, 5, 420.00, 80, 14000);
GO

INSERT INTO Flights
(RouteID, HelicopterID, FlightDate, DepartureTime, ArrivalTime, Price)
VALUES
(1, 1, '2026-05-15', '09:00', '10:30', 16000),
(1, 2, '2026-05-16', '14:00', '15:30', 17000),
(2, 3, '2026-05-17', '11:00', '12:00', 12500);
GO

INSERT INTO Bookings
(UserID, FlightID, PassengerCount, TotalPrice, BookingStatus)
VALUES
(1, 1, 2, 32000, N'Pending'),
(1, 2, 1, 17000, N'Pending');
GO

INSERT INTO BookingSeats
(BookingID, SeatNo, PassengerFullName, PassengerWeight, Gender)
VALUES
(1, 1, N'Ayşe Yılmaz', 82, N'Female'),
(1, 2, N'Ahmet Yılmaz', 60, N'Male');
GO

INSERT INTO Payments
(BookingID, Amount, PaymentMethod, TransactionNo, PaymentStatus)
VALUES
(1, 32000, N'Credit Card', 'TXN20260001', N'Completed');
GO

/* =========================
   TEST COMMANDS
   ========================= */

EXEC sp_SearchFlights
    @FromLocationID = 1,
    @ToLocationID = 2,
    @FlightDate = '2026-05-15';
GO

EXEC sp_GetAvailableSeats
    @FlightID = 1;
GO

-- Yeni rezervasyon oluşturmak için örnek:
-- EXEC sp_CreateBooking @UserID = 1, @FlightID = 1, @PassengerCount = 1;
-- GO
