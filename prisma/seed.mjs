import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

const services = [
  ["Social Media Consultancy", "social-media-consultancy", "18500.00"],
  ["Web & App Development", "web-app-development", "65000.00"],
  ["Digital Marketing", "digital-marketing", "24500.00"],
  ["Branding & Creative Strategy", "branding-creative-strategy", "32000.00"],
  ["E-Commerce Consulting", "e-commerce-consulting", "20000.00"],
];

const category = await prisma.serviceCategory.upsert({
  where: { slug: "digital-services" },
  update: {},
  create: { name: "Digital Services", slug: "digital-services" },
});

for (const [name, slug, price] of services) {
  await prisma.service.upsert({
    where: { slug },
    update: { name, price, categoryId: category.id, currency: "LKR", isActive: true },
    create: {
      name,
      slug,
      price,
      categoryId: category.id,
      currency: "LKR",
      isActive: true,
      shortDescription: `${name} service`,
      fullDescription: `${name} service details are confirmed during checkout.`,
      deliveryEstimate: "Confirmed after consultation",
    },
  });
}

await prisma.$disconnect();
