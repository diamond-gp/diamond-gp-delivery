CREATE TABLE `adminAccounts` (
	`id` int AUTO_INCREMENT NOT NULL,
	`adminId` varchar(50) NOT NULL,
	`passwordHash` varchar(255) NOT NULL,
	`name` varchar(100),
	`email` varchar(320),
	`status` enum('active','inactive') DEFAULT 'active',
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `adminAccounts_id` PRIMARY KEY(`id`),
	CONSTRAINT `adminAccounts_adminId_unique` UNIQUE(`adminId`)
);
--> statement-breakpoint
CREATE TABLE `attendanceRecords` (
	`id` int AUTO_INCREMENT NOT NULL,
	`staffId` int NOT NULL,
	`attendanceDate` date NOT NULL,
	`checkInTime` timestamp,
	`checkOutTime` timestamp,
	`status` enum('working','half_day_am','half_day_pm','absent') DEFAULT 'working',
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `attendanceRecords_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `dailyReports` (
	`id` int AUTO_INCREMENT NOT NULL,
	`staffId` int NOT NULL,
	`reportDate` date NOT NULL,
	`assignedArea` varchar(100) NOT NULL,
	`parcelCount` int DEFAULT 0,
	`postCount` int DEFAULT 0,
	`largeItem160` int DEFAULT 0,
	`largeItem170` int DEFAULT 0,
	`largeItem180` int DEFAULT 0,
	`largeItem200` int DEFAULT 0,
	`largeItem210` int DEFAULT 0,
	`totalDeliveries` int DEFAULT 0,
	`observations` text,
	`troubleReport` text,
	`nextDaySchedule` varchar(50),
	`settlementImageUrl` varchar(500),
	`settlementImageKey` varchar(500),
	`otherNotes` text,
	`status` enum('draft','submitted','confirmed') DEFAULT 'draft',
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `dailyReports_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `notifications` (
	`id` int AUTO_INCREMENT NOT NULL,
	`adminId` int,
	`title` varchar(255) NOT NULL,
	`content` text,
	`type` varchar(50),
	`relatedId` int,
	`isRead` boolean DEFAULT false,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `notifications_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `repairReservations` (
	`id` int AUTO_INCREMENT NOT NULL,
	`vehicleId` int NOT NULL,
	`staffId` int NOT NULL,
	`reservationDate` date NOT NULL,
	`repairType` varchar(100) NOT NULL,
	`description` text,
	`status` enum('pending','confirmed','completed','cancelled') DEFAULT 'pending',
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `repairReservations_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `staffReferrals` (
	`id` int AUTO_INCREMENT NOT NULL,
	`referrerStaffId` int NOT NULL,
	`referreeName` varchar(100) NOT NULL,
	`referreePhoneNumber` varchar(20) NOT NULL,
	`referreeAddress` text,
	`startDate` varchar(50),
	`commitment` varchar(50),
	`qrCodeData` text,
	`status` enum('pending','approved','rejected','hired') DEFAULT 'pending',
	`adminNotified` boolean DEFAULT false,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `staffReferrals_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `staffs` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`staffId` varchar(50) NOT NULL,
	`phoneNumber` varchar(20) NOT NULL,
	`address` text,
	`bankName` varchar(100),
	`bankBranch` varchar(100),
	`accountType` varchar(20),
	`accountNumber` varchar(50),
	`accountHolder` varchar(100),
	`joinDate` date,
	`dispatchCompany` varchar(100),
	`unitPrice` decimal(10,2),
	`monthlyLeaseAmount` decimal(10,2),
	`royaltyRate` decimal(5,2),
	`referrerId` int,
	`status` enum('active','inactive','suspended') DEFAULT 'active',
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `staffs_id` PRIMARY KEY(`id`),
	CONSTRAINT `staffs_staffId_unique` UNIQUE(`staffId`)
);
--> statement-breakpoint
CREATE TABLE `vehicles` (
	`id` int AUTO_INCREMENT NOT NULL,
	`vehicleType` varchar(100) NOT NULL,
	`licensePlate` varchar(20) NOT NULL,
	`inspectionDueDate` date NOT NULL,
	`oilChangeDueDate` date NOT NULL,
	`totalRepairCost` decimal(12,2) DEFAULT '0',
	`repairCount` int DEFAULT 0,
	`assignedStaffId` int,
	`status` enum('available','maintenance','retired') DEFAULT 'available',
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `vehicles_id` PRIMARY KEY(`id`),
	CONSTRAINT `vehicles_licensePlate_unique` UNIQUE(`licensePlate`)
);
