CREATE DATABASE HelicopterReservationDB;
GO

USE HelicopterReservationDB;
GO

CREATE TABLE Roles (
    RoleID INT PRIMARY KEY IDENTITY(1,1),
    RoleName NVARCHAR(50) NOT NULL UNIQUE
);

INSERT INTO Roles (RoleName)
VALUES 
('Admin'),
('Customer'),
('Agent'),
('Company');

CREATE TABLE Users (
    UserID INT PRIMARY KEY IDENTITY(1,1),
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

INSERT INTO Users
(FullName, Email, Phone, PasswordHash, RoleID)
VALUES
('Ayþe Yýlmaz', 'ayse@gmail.com', '5551112233', '1234', 2),
('Admin User', 'admin@gmail.com', '5559998877', '5678', 1);

CREATE TABLE Helicopters (
    HelicopterID INT PRIMARY KEY IDENTITY(1,1),
    Model NVARCHAR(100) NOT NULL,
    Capacity INT NOT NULL,
    RegistrationNo VARCHAR(30) NOT NULL UNIQUE,
    IsActive BIT NOT NULL DEFAULT 1,

    CONSTRAINT CHK_Helicopters_Capacity
        CHECK (Capacity > 0)
);

INSERT INTO Helicopters
(Model, Capacity, RegistrationNo)
VALUES
('Airbus H125', 6, 'TC-H001'),
('Bell 429', 7, 'TC-H002'),
('Leonardo AW109', 6, 'TC-H003');

CREATE TABLE Locations (
    LocationID INT PRIMARY KEY IDENTITY(1,1),
    LocationName NVARCHAR(100) NOT NULL,
    City NVARCHAR(50) NOT NULL,
    Country NVARCHAR(50) NOT NULL DEFAULT 'Turkey',
    IsActive BIT NOT NULL DEFAULT 1
);


INSERT INTO Locations
(LocationName, City)
VALUES
('Istanbul Heliport', 'Istanbul'),
('Bodrum Marina Pad', 'Mugla'),
('Antalya VIP Port', 'Antalya'),
('Cappadocia Helipad', 'Nevsehir'),
('Izmir Executive Pad', 'Izmir');

CREATE TABLE Routes (
    RouteID INT PRIMARY KEY IDENTITY(1,1),

    FromLocationID INT NOT NULL,
    ToLocationID INT NOT NULL,

    DistanceKM DECIMAL(6,2) NOT NULL,
    EstimatedMinutes INT NOT NULL,
    BasePrice DECIMAL(10,2) NOT NULL,

    IsActive BIT NOT NULL DEFAULT 1,

    CONSTRAINT FK_Routes_FromLocation
        FOREIGN KEY (FromLocationID)
        REFERENCES Locations(LocationID),

    CONSTRAINT FK_Routes_ToLocation
        FOREIGN KEY (ToLocationID)
        REFERENCES Locations(LocationID),

    CONSTRAINT CHK_Routes_Distance
        CHECK (DistanceKM > 0),

    CONSTRAINT CHK_Routes_Minutes
        CHECK (EstimatedMinutes > 0),

    CONSTRAINT CHK_Routes_Price
        CHECK (BasePrice > 0),

    CONSTRAINT CHK_Routes_DifferentLocations
        CHECK (FromLocationID <> ToLocationID)
);

INSERT INTO Routes
(FromLocationID, ToLocationID, DistanceKM, EstimatedMinutes, BasePrice)
VALUES
(1, 2, 460.50, 90, 15000),
(2, 3, 290.00, 60, 12000),
(1, 3, 700.00, 120, 22000),
(3, 5, 420.00, 80, 14000);

CREATE TABLE Flights (
    FlightID INT PRIMARY KEY IDENTITY(1,1),

    RouteID INT NOT NULL,
    HelicopterID INT NOT NULL,

    FlightDate DATE NOT NULL,

    DepartureTime TIME NOT NULL,
    ArrivalTime TIME NOT NULL,

    Price DECIMAL(10,2) NOT NULL,

    FlightStatus NVARCHAR(20) NOT NULL DEFAULT 'Scheduled',

    CreatedDate DATETIME NOT NULL DEFAULT GETDATE(),

    CONSTRAINT FK_Flights_Routes
        FOREIGN KEY (RouteID)
        REFERENCES Routes(RouteID),

    CONSTRAINT FK_Flights_Helicopters
        FOREIGN KEY (HelicopterID)
        REFERENCES Helicopters(HelicopterID),

    CONSTRAINT CHK_Flights_Price
        CHECK (Price > 0),

    CONSTRAINT CHK_Flights_Status
        CHECK (FlightStatus IN
        ('Scheduled', 'Completed', 'Cancelled'))
);

INSERT INTO Flights
(RouteID, HelicopterID, FlightDate,
DepartureTime, ArrivalTime, Price)
VALUES
(1, 1, '2026-05-15', '09:00', '10:30', 16000),

(1, 2, '2026-05-16', '14:00', '15:30', 17000),

(2, 3, '2026-05-17', '11:00', '12:00', 12500);

CREATE TABLE Bookings (
    BookingID INT PRIMARY KEY IDENTITY(1,1),

    UserID INT NOT NULL,
    FlightID INT NOT NULL,

    BookingDate DATETIME NOT NULL DEFAULT GETDATE(),

    PassengerCount INT NOT NULL,

    TotalPrice DECIMAL(10,2) NOT NULL,

    BookingStatus NVARCHAR(20)
        NOT NULL DEFAULT 'Pending',

    CONSTRAINT FK_Bookings_Users
        FOREIGN KEY (UserID)
        REFERENCES Users(UserID),

    CONSTRAINT FK_Bookings_Flights
        FOREIGN KEY (FlightID)
        REFERENCES Flights(FlightID),

    CONSTRAINT CHK_Bookings_PassengerCount
        CHECK (PassengerCount > 0),

    CONSTRAINT CHK_Bookings_TotalPrice
        CHECK (TotalPrice >= 0),

    CONSTRAINT CHK_Bookings_Status
        CHECK (BookingStatus IN
        ('Pending', 'Paid', 'Cancelled'))
);

INSERT INTO Bookings
(UserID, FlightID, PassengerCount,
TotalPrice)
VALUES
(1, 1, 2, 32000),

(1, 2, 1, 17000);

CREATE TABLE BookingSeats (
    BookingSeatID INT PRIMARY KEY IDENTITY(1,1),

    BookingID INT NOT NULL,

    SeatNo INT NOT NULL,

    PassengerFullName NVARCHAR(100) NOT NULL,

    PassengerWeight DECIMAL(5,2) NOT NULL,

    Gender NVARCHAR(10) NOT NULL,

    CONSTRAINT FK_BookingSeats_Bookings
        FOREIGN KEY (BookingID)
        REFERENCES Bookings(BookingID),

    CONSTRAINT CHK_BookingSeats_Weight
        CHECK (PassengerWeight > 0),

    CONSTRAINT CHK_BookingSeats_Gender
        CHECK (Gender IN ('Male', 'Female')),

    CONSTRAINT UQ_Booking_Seat
        UNIQUE (BookingID, SeatNo)
);

INSERT INTO BookingSeats
(BookingID, SeatNo,
PassengerFullName,
PassengerWeight,
Gender)
VALUES
(1, 1, 'Ayþe Yýlmaz', 82, 'Female'),

(1, 2, 'Ahmet Yýlmaz', 60, 'Male');

CREATE TABLE Payments (
    PaymentID INT PRIMARY KEY IDENTITY(1,1),

    BookingID INT NOT NULL,

    Amount DECIMAL(10,2) NOT NULL,

    PaymentMethod NVARCHAR(30) NOT NULL,

    TransactionNo VARCHAR(100) NOT NULL UNIQUE,

    PaymentStatus NVARCHAR(20)
        NOT NULL DEFAULT 'Pending',

    PaymentDate DATETIME NOT NULL DEFAULT GETDATE(),

    CONSTRAINT FK_Payments_Bookings
        FOREIGN KEY (BookingID)
        REFERENCES Bookings(BookingID),

    CONSTRAINT CHK_Payments_Amount
        CHECK (Amount > 0),

    CONSTRAINT CHK_Payments_Method
        CHECK (PaymentMethod IN
        ('Credit Card', 'Bank Transfer', 'Cash')),

    CONSTRAINT CHK_Payments_Status
        CHECK (PaymentStatus IN
        ('Pending', 'Completed', 'Failed'))
);

INSERT INTO Payments
(BookingID, Amount,
PaymentMethod,
TransactionNo,
PaymentStatus)
VALUES
(1, 32000,
'Credit Card',
'TXN20260001',
'Completed');

CREATE TRIGGER TR_CheckSeatAvailability
ON BookingSeats
INSTEAD OF INSERT
AS
BEGIN

    -- Ayný uçuþta ayný koltuk alýnmýþ mý?
    IF EXISTS (
        SELECT 1
        FROM BookingSeats BS
        INNER JOIN Bookings B
            ON BS.BookingID = B.BookingID

        INNER JOIN inserted I
            ON BS.SeatNo = I.SeatNo

        INNER JOIN Bookings NewBooking
            ON I.BookingID = NewBooking.BookingID

        WHERE B.FlightID = NewBooking.FlightID
    )
    BEGIN
        RAISERROR (
        'This seat is already reserved for this flight.',
        16,
        1
        );

        ROLLBACK TRANSACTION;
        RETURN;
    END

    -- Eðer koltuk boþsa ekle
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

CREATE PROCEDURE sp_CreateBooking
(
    @UserID INT,
    @FlightID INT,
    @PassengerCount INT
)
AS
BEGIN

    DECLARE @FlightPrice DECIMAL(10,2);
    DECLARE @TotalPrice DECIMAL(10,2);

    -- Uçuþ fiyatýný al
    SELECT @FlightPrice = Price
    FROM Flights
    WHERE FlightID = @FlightID;

    -- Toplam fiyat hesapla
    SET @TotalPrice =
        @FlightPrice * @PassengerCount;

    -- Rezervasyon oluþtur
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
        'Pending'
    );

    PRINT 'Booking created successfully';

END;

EXEC sp_CreateBooking
    @UserID = 1,
    @FlightID = 1,
    @PassengerCount = 2;

	ALTER PROCEDURE sp_CreateBooking
(
    @UserID INT,
    @FlightID INT,
    @PassengerCount INT
)
AS
BEGIN

    DECLARE @FlightPrice DECIMAL(10,2);
    DECLARE @TotalPrice DECIMAL(10,2);

    DECLARE @Capacity INT;
    DECLARE @ReservedSeats INT;

    ------------------------------------------------
    -- Uçuþ fiyatý
    ------------------------------------------------

    SELECT @FlightPrice = Price
    FROM Flights
    WHERE FlightID = @FlightID;

    ------------------------------------------------
    -- Helikopter kapasitesi
    ------------------------------------------------

    SELECT @Capacity = H.Capacity
    FROM Flights F
    INNER JOIN Helicopters H
        ON F.HelicopterID = H.HelicopterID
    WHERE F.FlightID = @FlightID;

    ------------------------------------------------
    -- Satýlmýþ koltuk sayýsý
    ------------------------------------------------

    SELECT @ReservedSeats =
        ISNULL(SUM(PassengerCount), 0)
    FROM Bookings
    WHERE FlightID = @FlightID
    AND BookingStatus <> 'Cancelled';

    ------------------------------------------------
    -- Kapasite kontrolü
    ------------------------------------------------

    IF (@ReservedSeats + @PassengerCount)
        > @Capacity
    BEGIN

        RAISERROR
        (
            'Helicopter capacity exceeded.',
            16,
            1
        );

        RETURN;
    END

    ------------------------------------------------
    -- Toplam fiyat
    ------------------------------------------------

    SET @TotalPrice =
        @FlightPrice * @PassengerCount;

    ------------------------------------------------
    -- Rezervasyon oluþtur
    ------------------------------------------------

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
        'Pending'
    );

    PRINT 'Booking created successfully';

END;

CREATE TRIGGER TR_PaymentCompleted
ON Payments
AFTER INSERT
AS
BEGIN

    UPDATE B
    SET B.BookingStatus = 'Paid'

    FROM Bookings B
    INNER JOIN inserted I
        ON B.BookingID = I.BookingID

    WHERE I.PaymentStatus = 'Completed';

END;

INSERT INTO Payments
(
    BookingID,
    Amount,
    PaymentMethod,
    TransactionNo,
    PaymentStatus
)
VALUES
(
    1,
    32000,
    'Credit Card',
    'TXN999',
    'Completed'
);

CREATE PROCEDURE sp_SearchFlights
(
    @FromLocationID INT,
    @ToLocationID INT,
    @FlightDate DATE
)
AS
BEGIN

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
                    AND B.BookingStatus <> 'Cancelled'
                ),
                0
            )
        ) AS AvailableSeats

    FROM Flights F

    INNER JOIN Routes R
        ON F.RouteID = R.RouteID

    INNER JOIN Locations L1
        ON R.FromLocationID = L1.LocationID

    INNER JOIN Locations L2
        ON R.ToLocationID = L2.LocationID

    INNER JOIN Helicopters H
        ON F.HelicopterID = H.HelicopterID

    WHERE
        R.FromLocationID = @FromLocationID
        AND R.ToLocationID = @ToLocationID
        AND F.FlightDate = @FlightDate
        AND F.FlightStatus = 'Scheduled';

END;

CREATE PROCEDURE sp_GetAvailableSeats
(
    @FlightID INT
)
AS
BEGIN

    DECLARE @Capacity INT;

    ------------------------------------------------
    -- Helikopter kapasitesini al
    ------------------------------------------------

    SELECT @Capacity = H.Capacity
    FROM Flights F
    INNER JOIN Helicopters H
        ON F.HelicopterID = H.HelicopterID
    WHERE F.FlightID = @FlightID;

    ------------------------------------------------
    -- Koltuk numaralarýný oluþtur
    ------------------------------------------------

    ;WITH Numbers AS
    (
        SELECT 1 AS SeatNo

        UNION ALL

        SELECT SeatNo + 1
        FROM Numbers
        WHERE SeatNo < @Capacity
    )

    ------------------------------------------------
    -- Boþ koltuklarý getir
    ------------------------------------------------

    SELECT N.SeatNo

    FROM Numbers N

    WHERE N.SeatNo NOT IN
    (
        SELECT BS.SeatNo
        FROM BookingSeats BS
        INNER JOIN Bookings B
            ON BS.BookingID = B.BookingID

        WHERE B.FlightID = @FlightID
        AND B.BookingStatus <> 'Cancelled'
    )

    OPTION (MAXRECURSION 100);

END;

