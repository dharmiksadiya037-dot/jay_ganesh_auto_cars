import "dotenv/config";
import mongoose from "mongoose";
import { connectDB } from "../config/db.js";
import { DEFAULT_CAR_CATEGORY } from "../config/carOptions.js";
import User from "../models/User.js";
import Car from "../models/Car.js";
import Booking from "../models/Booking.js";
import Contact from "../models/Contact.js";
import Transaction from "../models/Transaction.js";
import Product from "../models/Product.js";
import Invoice from "../models/Invoice.js";
import { nextInvoiceNumber } from "../models/Counter.js";

const img = (id) => `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=1200&q=80`;

const sampleCars = [
  {
    title: "Maruti Suzuki Swift VXi",
    brand: "Maruti Suzuki",
    category: "Hatchback",
    model: "Swift",
    year: 2021,
    price: 620000,
    condition: "Used",
    fuelType: "Petrol",
    transmission: "Manual",
    kmDriven: 32000,
    color: "Solid Fire Red",
    seats: 5,
    owners: 1,
    registrationNumber: "GJ 01 AB 1234",
    featured: true,
    images: [img("1549317661-bd32c8ce0db2"), img("1552519507-da3b142c6e3d")],
    features: ["Touchscreen infotainment", "Apple CarPlay", "Rear camera", "Alloy wheels"],
    description:
      "Single-owner Swift VXi in excellent condition. Full service history, new tyres and zero accident history. Perfect city car with great mileage.",
  },
  {
    title: "Hyundai Creta SX Diesel",
    brand: "Hyundai",
    category: "SUV",
    model: "Creta",
    year: 2023,
    price: 1580000,
    condition: "Used",
    fuelType: "Diesel",
    transmission: "Automatic",
    kmDriven: 14500,
    color: "Polar White",
    seats: 5,
    owners: 1,
    registrationNumber: "GJ 05 CD 5678",
    featured: true,
    images: [img("1583121274602-3e2820c69888"), img("1503376780353-7e6692767b70")],
    features: ["Panoramic sunroof", "Ventilated seats", "ADAS", "Bose sound system"],
    description:
      "Top-end Creta SX(O) with panoramic sunroof and full ADAS. Company maintained, under warranty, showroom condition.",
  },
  {
    title: "Tata Nexon XZ+ Petrol",
    brand: "Tata",
    category: "SUV",
    model: "Nexon",
    year: 2022,
    price: 1050000,
    condition: "Used",
    fuelType: "Petrol",
    transmission: "Manual",
    kmDriven: 21000,
    color: "Foliage Green",
    seats: 5,
    owners: 1,
    featured: false,
    images: [img("1553440569-bcc63803a83d"), img("1494976388531-d1058494cdd8")],
    features: ["5-star safety rating", "Electric sunroof", "Cruise control", "Harmon sound"],
    description:
      "Well-kept Nexon XZ+ with 5-star crash safety, sunroof and connected car tech. All services done at authorized workshop.",
  },
  {
    title: "Mahindra Thar LX 4x4",
    brand: "Mahindra",
    category: "SUV",
    model: "Thar",
    year: 2022,
    price: 1490000,
    condition: "Used",
    fuelType: "Diesel",
    transmission: "Manual",
    kmDriven: 28000,
    color: "Red Rage",
    seats: 4,
    owners: 1,
    featured: true,
    images: [img("1533473359331-0135ef1b58bf"), img("1511919884226-fd3cad34687c")],
    features: ["4x4 low range", "Convertible roof", "Touchscreen", "Cruise control"],
    description:
      "Iconic Thar LX 4x4 in Red Rage. Never taken off-road, meticulously maintained, with genuine accessories fitted.",
  },
  {
    title: "Honda City ZX CVT",
    brand: "Honda",
    category: "Sedan",
    model: "City",
    year: 2020,
    price: 980000,
    condition: "Used",
    fuelType: "Petrol",
    transmission: "Automatic",
    kmDriven: 41000,
    color: "Platinum White Pearl",
    seats: 5,
    owners: 2,
    images: [img("1502877338535-766e1452684a"), img("1542362567-b07e54358753")],
    features: ["Sunroof", "Lane watch camera", "Paddle shifters", "Alexa remote"],
    description:
      "Reliable Honda City ZX CVT with smooth automatic gearbox. Complete service records available, tyres at 80%.",
  },
  {
    title: "Toyota Fortuner Legender 4x4",
    brand: "Toyota",
    category: "SUV",
    model: "Fortuner",
    year: 2023,
    price: 4250000,
    condition: "Used",
    fuelType: "Diesel",
    transmission: "Automatic",
    kmDriven: 12000,
    color: "Attitude Black",
    seats: 7,
    owners: 1,
    featured: true,
    images: [img("1550355291-bbee04a92027"), img("1568605117036-5fe5e7bab0b7")],
    features: ["4x4", "JBL audio", "Ventilated seats", "360 camera", "Powered tailgate"],
    description:
      "Flagship Fortuner Legender 4x4, barely used and fully loaded. A true statement SUV with bulletproof reliability.",
  },
  {
    title: "Kia Seltos HTX Turbo",
    brand: "Kia",
    category: "SUV",
    model: "Seltos",
    year: 2023,
    price: 1620000,
    condition: "New",
    fuelType: "Petrol",
    transmission: "Automatic",
    kmDriven: 0,
    color: "Intense Red",
    seats: 5,
    owners: 1,
    images: [img("1494976388531-d1058494cdd8"), img("1503376780353-7e6692767b70")],
    features: ["Turbo DCT", "Bose audio", "Ventilated seats", "ADAS Level 2"],
    description:
      "Brand-new Seltos HTX Turbo with 1.5L turbo petrol and 7-speed DCT. Full factory warranty and free first service.",
  },
  {
    title: "MG ZS EV Exclusive",
    brand: "MG",
    category: "SUV",
    model: "ZS EV",
    year: 2023,
    price: 2350000,
    condition: "Used",
    fuelType: "Electric",
    transmission: "Automatic",
    kmDriven: 9000,
    color: "Currant Red",
    seats: 5,
    owners: 1,
    images: [img("1593941707882-a5bba14938c7"), img("1619767886558-efdc259cde1a")],
    features: ["461 km range", "Panoramic sunroof", "Fast charging", "MG i-Smart"],
    description:
      "Low-mileage ZS EV Exclusive with 461 km claimed range. Battery health 98%, home charger included.",
  },
  {
    title: "Maruti Suzuki Baleno Zeta",
    brand: "Maruti Suzuki",
    category: "Hatchback",
    model: "Baleno",
    year: 2022,
    price: 810000,
    condition: "Used",
    fuelType: "Petrol",
    transmission: "Manual",
    kmDriven: 19000,
    color: "Nexa Blue",
    seats: 5,
    owners: 1,
    images: [img("1552519507-da3b142c6e3d"), img("1549317661-bd32c8ce0db2")],
    features: ["360 camera", "Head-up display", "Apple CarPlay", "Cruise control"],
    description:
      "Premium Baleno Zeta with head-up display and 360-degree camera. Excellent fuel economy and low running cost.",
  },
  {
    title: "Hyundai Verna SX(O) Turbo",
    brand: "Hyundai",
    category: "Sedan",
    model: "Verna",
    year: 2021,
    price: 1240000,
    condition: "Used",
    fuelType: "Petrol",
    transmission: "Automatic",
    kmDriven: 26000,
    color: "Fiery Red",
    seats: 5,
    owners: 1,
    images: [img("1542362567-b07e54358753"), img("1502877338535-766e1452684a")],
    features: ["Turbo petrol", "Sunroof", "Ventilated seats", "BlueLink connected car"],
    description:
      "Sporty Verna SX(O) Turbo with DCT gearbox. One owner, non-accidental, complete Hyundai service history.",
  },
  {
    title: "Tata Punch Adventure",
    brand: "Tata",
    category: "SUV",
    model: "Punch",
    year: 2022,
    price: 760000,
    condition: "Used",
    fuelType: "Petrol",
    transmission: "Manual",
    kmDriven: 17000,
    color: "Tropical Mist",
    seats: 5,
    owners: 1,
    images: [img("1553440569-bcc63803a83d"), img("1583121274602-3e2820c69888")],
    features: ["5-star safety", "Traction control", "Touchscreen", "Auto headlamps"],
    description:
      "Compact SUV Punch Adventure with 5-star safety. Ideal first car, low kilometres and pristine interiors.",
  },
  {
    title: "Mahindra XUV700 AX7 Diesel",
    brand: "Mahindra",
    category: "SUV",
    model: "XUV700",
    year: 2023,
    price: 2480000,
    condition: "Used",
    fuelType: "Diesel",
    transmission: "Automatic",
    kmDriven: 11000,
    color: "Midnight Black",
    seats: 7,
    owners: 1,
    status: "reserved",
    images: [img("1619767886558-efdc259cde1a"), img("1550355291-bbee04a92027")],
    features: ["ADAS", "Sony 3D audio", "Panoramic sunroof", "7 seats", "AWD"],
    description:
      "Loaded XUV700 AX7 diesel automatic with ADAS and panoramic sunroof. Currently reserved — enquire for similar stock.",
  },
];

const estimatedPurchasePrice = (car) =>
  Math.round((car.price * (car.condition === "New" ? 0.94 : 0.84)) / 1000) * 1000;

const withInventory = (cars) =>
  cars.map((car, index) => ({
    ...car,
    stockNumber: car.stockNumber || `JG-${String(1001 + index).padStart(4, "0")}`,
    purchasePrice: car.purchasePrice || estimatedPurchasePrice(car),
    purchaseDate: car.purchaseDate || new Date(Date.now() - (index + 2) * 12 * 24 * 60 * 60 * 1000),
    vendor: car.vendor || (car.condition === "New" ? `${car.brand} dealership` : "Direct purchase"),
  }));

const run = async () => {
  try {
    await connectDB();
    const fresh = process.argv.includes("--fresh");

    if (fresh) {
      await Promise.all([
        User.deleteMany({}),
        Car.deleteMany({}),
        Booking.deleteMany({}),
        Contact.deleteMany({}),
        Product.deleteMany({}),
        Invoice.deleteMany({}),
        Transaction.deleteMany({}),
      ]);
      console.log("Cleared existing collections (--fresh)");
    }

    const admin =
      (await User.findOne({ email: "admin@jayganesh.com" })) ||
      (await User.create({
        name: "Jay Ganesh Admin",
        email: "admin@jayganesh.com",
        password: "Admin@123",
        phone: "+91 78744 33410",
        role: "admin",
      }));

    const customer =
      (await User.findOne({ email: "customer@example.com" })) ||
      (await User.create({
        name: "Rahul Patel",
        email: "customer@example.com",
        password: "Customer@123",
        phone: "+91 98765 43210",
        role: "customer",
      }));

    if ((await Car.countDocuments()) === 0) {
      await Car.insertMany(withInventory(sampleCars).map((car) => ({ ...car, createdBy: admin._id })));
      console.log(`Inserted ${sampleCars.length} sample cars`);
    } else {
      // Backfill category on older inventory rows so category-wise browsing works.
      const categoryByModel = Object.fromEntries(sampleCars.map((car) => [car.model, car.category]));
      const legacyCars = await Car.find({
        $or: [{ category: { $exists: false } }, { category: null }, { category: "" }],
      });

      for (const car of legacyCars) {
        car.category = categoryByModel[car.model] || DEFAULT_CAR_CATEGORY;
        await car.save();
      }

      if (legacyCars.length > 0) {
        console.log(`Backfilled category for ${legacyCars.length} existing cars`);
      }

      // Backfill internal stock + purchase details used by the inventory module.
      const inventoryCars = await Car.find({})
        .select("+stockNumber +purchasePrice +purchaseDate +vendor")
        .sort({ createdAt: 1 });
      let inventoryFilled = 0;

      for (const [index, car] of inventoryCars.entries()) {
        let changed = false;
        if (!car.stockNumber) {
          car.stockNumber = `JG-${String(2001 + index).padStart(4, "0")}`;
          changed = true;
        }
        if (!car.purchasePrice) {
          car.purchasePrice = estimatedPurchasePrice(car);
          changed = true;
        }
        if (!car.purchaseDate) {
          car.purchaseDate = car.createdAt || new Date();
          changed = true;
        }
        if (!car.vendor) {
          car.vendor = car.condition === "New" ? `${car.brand} dealership` : "Direct purchase";
          changed = true;
        }
        if (changed) {
          await car.save();
          inventoryFilled += 1;
        }
      }

      if (inventoryFilled > 0) {
        console.log(`Backfilled inventory details for ${inventoryFilled} cars`);
      }
      console.log("Cars already exist — skipping car seed (use --fresh to reseed)");
    }

    // Seed a small accounting ledger once so the finance dashboard has demo data.
    if ((await Transaction.countDocuments()) === 0) {
      const cars = await Car.find({}).select("+purchasePrice +stockNumber").sort({ price: -1 }).limit(3);

      if (cars.length > 0) {
        const monthsAgo = (months, day = 10) =>
          new Date(new Date().getFullYear(), new Date().getMonth() - months, day);

        const entries = [
          {
            type: "expense",
            category: "Car purchase",
            amount: cars[0].purchasePrice || estimatedPurchasePrice(cars[0]),
            date: monthsAgo(4, 6),
            method: "Bank transfer",
            reference: cars[0].stockNumber,
            description: `Stock purchase — ${cars[0].title}`,
          },
          {
            type: "income",
            category: "Car sale",
            amount: cars[0].price,
            date: monthsAgo(3, 22),
            method: "Bank transfer",
            reference: cars[0].stockNumber,
            description: `Sale — ${cars[0].title}`,
          },
          {
            type: "expense",
            category: "Rent",
            amount: 45000,
            date: monthsAgo(2, 3),
            method: "UPI",
            description: "Showroom rent",
          },
          {
            type: "expense",
            category: "Car purchase",
            amount: cars[1]?.purchasePrice || estimatedPurchasePrice(cars[1] || cars[0]),
            date: monthsAgo(2, 18),
            method: "Cheque",
            reference: cars[1]?.stockNumber || "",
            description: cars[1] ? `Stock purchase — ${cars[1].title}` : "Stock purchase",
          },
          {
            type: "expense",
            category: "Salary",
            amount: 120000,
            date: monthsAgo(1, 1),
            method: "Bank transfer",
            description: "Team salaries",
          },
          {
            type: "income",
            category: "Car sale",
            amount: cars[2]?.price || cars[0].price,
            date: monthsAgo(1, 20),
            method: "Bank transfer",
            reference: cars[2]?.stockNumber || "",
            description: cars[2] ? `Sale — ${cars[2].title}` : "Car sale",
          },
          {
            type: "expense",
            category: "Marketing",
            amount: 35000,
            date: monthsAgo(0, 4),
            method: "Card",
            description: "Online listing ads",
          },
        ];

        await Transaction.insertMany(entries.map((entry) => ({ ...entry, createdBy: admin._id })));
        console.log("Inserted sample accounting entries");
      }
    }

    // Seed a POS catalogue once so billing, invoices and reports have demo items.
    if ((await Product.countDocuments()) === 0) {
      const sampleProducts = [
        {
          name: "Premium leatherette seat cover",
          sku: "ACC-SEAT-01",
          category: "Accessory",
          price: 6500,
          taxRate: 18,
          stock: 12,
          unit: "set",
          description: "Custom-fit leatherette seat covers with red stitching.",
        },
        {
          name: "7D floor mats",
          sku: "ACC-MAT-01",
          category: "Accessory",
          price: 3200,
          taxRate: 18,
          stock: 20,
          unit: "set",
          description: "Dust-proof 7D mats with company logo.",
        },
        {
          name: "Ceramic coating — 3 years",
          sku: "SRV-CERAMIC",
          category: "Service",
          price: 18500,
          taxRate: 18,
          stock: 0,
          trackStock: false,
          unit: "job",
          description: "Three-layer ceramic coating with yearly top-up.",
        },
        {
          name: "Premium detailing wash",
          sku: "SRV-DETAIL",
          category: "Service",
          price: 3500,
          taxRate: 18,
          stock: 0,
          trackStock: false,
          unit: "job",
          description: "Interior + exterior deep clean and polish.",
        },
        {
          name: "Comprehensive insurance — 1 year",
          sku: "INS-COMP-01",
          category: "Insurance",
          price: 21000,
          taxRate: 18,
          stock: 0,
          trackStock: false,
          unit: "policy",
          description: "Zero-depreciation comprehensive cover.",
        },
        {
          name: "RTO registration & transfer",
          sku: "RTO-REG-01",
          category: "RTO / Registration",
          price: 12500,
          taxRate: 18,
          stock: 0,
          trackStock: false,
          unit: "job",
          description: "Registration, transfer and smart card charges.",
        },
        {
          name: "Extended warranty — 2 years",
          sku: "WAR-EXT-02",
          category: "Extended warranty",
          price: 16400,
          taxRate: 18,
          stock: 0,
          trackStock: false,
          unit: "policy",
          description: "Engine and transmission protection up to 2 years.",
        },
        {
          name: "Door visor set",
          sku: "ACC-VISOR-01",
          category: "Accessory",
          price: 1450,
          taxRate: 18,
          stock: 25,
          unit: "set",
          description: "Smoked door visors with chrome trim.",
        },
        {
          name: "Reverse parking camera",
          sku: "ACC-CAM-01",
          category: "Accessory",
          price: 4800,
          taxRate: 18,
          stock: 8,
          unit: "pc",
          description: "HD reverse camera with night vision.",
        },
        {
          name: "Teflon paint protection",
          sku: "SRV-TEFLON",
          category: "Service",
          price: 6200,
          taxRate: 18,
          stock: 0,
          trackStock: false,
          unit: "job",
          description: "Teflon coating with 1-year gloss warranty.",
        },
      ];

      await Product.insertMany(sampleProducts);
      console.log(`Inserted ${sampleProducts.length} POS products`);
    }

    // Seed a few customer-wise invoices so billing, customers and reports have data.
    if ((await Invoice.countDocuments()) === 0) {
      const daysAgo = (days) => {
        const date = new Date();
        date.setDate(date.getDate() - days);
        date.setHours(11, 30, 0, 0);
        return date;
      };

      const catalogue = await Product.find({}).sort({ price: -1 }).limit(8);
      const bySku = Object.fromEntries(catalogue.map((product) => [product.sku, product]));
      const availableCars = await Car.find({ status: "available" }).sort({ price: -1 }).limit(3);

      const productItem = (sku, quantity = 1, fallback) => {
        const product = bySku[sku];
        if (product) {
          return {
            kind: product.category === "Service" ? "service" : "product",
            ref: product._id,
            name: product.name,
            quantity,
            unitPrice: product.price,
            taxRate: product.taxRate,
          };
        }
        return fallback;
      };

      const createSeedInvoice = async ({
        customerInfo,
        items,
        payments,
        salesperson,
        notes,
        date,
        soldCar,
      }) => {
        const invoice = await Invoice.create({
          invoiceNumber: await nextInvoiceNumber(date),
          customer: customerInfo,
          items,
          payments: payments.map((payment) => ({ ...payment, date, recordedBy: admin._id })),
          salesperson,
          notes,
          date,
          createdBy: admin._id,
        });

        const usesCar = invoice.items.some((item) => item.kind === "car");
        const usesService = invoice.items.some((item) => item.kind === "service");

        for (const payment of invoice.payments) {
          const transaction = await Transaction.create({
            type: "income",
            category: usesCar ? "Car sale" : usesService ? "Service income" : "Other income",
            amount: payment.amount,
            date: payment.date,
            method: payment.method,
            reference: invoice.invoiceNumber,
            description: `Invoice ${invoice.invoiceNumber} — ${invoice.customer.name}`,
            car: soldCar?._id,
            invoice: invoice._id,
            createdBy: admin._id,
          });
          payment.transaction = transaction._id;
        }

        if (invoice.payments.length > 0) await invoice.save();

        if (soldCar) {
          const carLine = invoice.items.find((item) => item.kind === "car");
          soldCar.status = "sold";
          soldCar.soldPrice = carLine?.unitPrice || soldCar.price;
          soldCar.soldDate = date;
          await soldCar.save();
        }

        return invoice;
      };

      const car = availableCars[0];
      if (car) {
        await createSeedInvoice({
          customerInfo: {
            user: customer._id,
            name: customer.name,
            phone: customer.phone || "",
            email: customer.email,
            address: "B-204, Satellite, Ahmedabad",
          },
          items: [
            {
              kind: "car",
              ref: car._id,
              name: `${car.title}${car.registrationNumber ? ` (${car.registrationNumber})` : ""}`,
              quantity: 1,
              unitPrice: car.price,
              taxRate: 0,
            },
            productItem("INS-COMP-01", 1, {
              kind: "service",
              name: "Comprehensive insurance — 1 year",
              quantity: 1,
              unitPrice: 21000,
              taxRate: 18,
            }),
          ],
          payments: [{ amount: car.price, method: "Bank transfer" }],
          salesperson: "Jay Ganesh Admin",
          notes: "Delivery completed. Insurance policy emailed to the customer.",
          date: daysAgo(38),
          soldCar: car,
        });
      }

      const walkIn = availableCars[1];
      await createSeedInvoice({
        customerInfo: {
          name: "Priya Shah",
          phone: "+91 99887 76655",
          email: "priya.shah@example.com",
          address: "C-12, Vastrapur, Ahmedabad",
        },
        items: [
          productItem("ACC-SEAT-01", 1, {
            kind: "product",
            name: "Premium leatherette seat cover",
            quantity: 1,
            unitPrice: 6500,
            taxRate: 18,
          }),
          productItem("ACC-MAT-01", 1, {
            kind: "product",
            name: "7D floor mats",
            quantity: 1,
            unitPrice: 3200,
            taxRate: 18,
          }),
          walkIn
            ? {
                kind: "car",
                ref: walkIn._id,
                name: `${walkIn.title}${walkIn.registrationNumber ? ` (${walkIn.registrationNumber})` : ""}`,
                quantity: 1,
                unitPrice: walkIn.price,
                taxRate: 0,
              }
            : {
                kind: "service",
                name: "Extended warranty — 2 years",
                quantity: 1,
                unitPrice: 16400,
                taxRate: 18,
              },
        ],
        payments: [{ amount: 50000, method: "Cheque" }],
        salesperson: "Jay Ganesh Admin",
        notes: "Balance due at delivery. Accessories fitted in-house.",
        date: daysAgo(19),
        soldCar: walkIn,
      });

      await createSeedInvoice({
        customerInfo: {
          name: "Amit Desai",
          phone: "+91 90999 12345",
          email: "amit.desai@example.com",
          address: "A-9, Bopal, Ahmedabad",
        },
        items: [
          productItem("SRV-DETAIL", 1, {
            kind: "service",
            name: "Premium detailing wash",
            quantity: 1,
            unitPrice: 3500,
            taxRate: 18,
          }),
          productItem("SRV-CERAMIC", 1, {
            kind: "service",
            name: "Ceramic coating — 3 years",
            quantity: 1,
            unitPrice: 18500,
            taxRate: 18,
          }),
          productItem("ACC-VISOR-01", 1, {
            kind: "product",
            name: "Door visor set",
            quantity: 1,
            unitPrice: 1450,
            taxRate: 18,
          }),
        ],
        payments: [{ amount: 20000, method: "UPI" }],
        salesperson: "Jay Ganesh Admin",
        notes: "Vehicle picked up for detailing; delivery promised in 2 days.",
        date: daysAgo(6),
      });

      console.log("Inserted sample customer invoices");
    }

    console.log("\nSeed complete. Demo accounts:");
    console.log("  Admin    : admin@jayganesh.com / Admin@123");
    console.log(`  Customer : ${customer.email} / Customer@123`);
    console.log("  Admin id :", admin._id.toString());

    await mongoose.disconnect();
    process.exit(0);
  } catch (err) {
    console.error("Seed failed:", err);
    process.exit(1);
  }
};

run();
