-- CreateTable
CREATE TABLE "regions" (
    "id" SERIAL NOT NULL,
    "name" VARCHAR(50) NOT NULL,

    CONSTRAINT "regions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "provinces" (
    "id" SERIAL NOT NULL,
    "name" VARCHAR(100) NOT NULL,
    "regionId" INTEGER NOT NULL,

    CONSTRAINT "provinces_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "districts" (
    "id" SERIAL NOT NULL,
    "name" VARCHAR(100) NOT NULL,
    "provinceId" INTEGER NOT NULL,

    CONSTRAINT "districts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "food_types" (
    "id" SERIAL NOT NULL,
    "name" VARCHAR(100) NOT NULL,

    CONSTRAINT "food_types_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "restaurants" (
    "id" SERIAL NOT NULL,
    "tatPlaceId" VARCHAR(24) NOT NULL,
    "nameTh" VARCHAR(150) NOT NULL,
    "nameEn" VARCHAR(150),
    "address" VARCHAR(255),
    "postcode" VARCHAR(10),
    "latitude" DECIMAL(10,7),
    "longitude" DECIMAL(10,7),
    "phone" VARCHAR(255),
    "email" VARCHAR(500),
    "website" VARCHAR(1000),
    "facebook" VARCHAR(1000),
    "highlight" TEXT,
    "recommendFood" TEXT,
    "openingNote" TEXT,
    "acceptsCredit" BOOLEAN NOT NULL DEFAULT false,
    "acceptsCash" BOOLEAN NOT NULL DEFAULT false,
    "districtId" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "restaurants_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "restaurant_food_types" (
    "restaurantId" INTEGER NOT NULL,
    "foodTypeId" INTEGER NOT NULL,

    CONSTRAINT "restaurant_food_types_pkey" PRIMARY KEY ("restaurantId","foodTypeId")
);

-- CreateTable
CREATE TABLE "michelin_awards" (
    "restaurantId" INTEGER NOT NULL,
    "year" SMALLINT NOT NULL,
    "level" VARCHAR(50),

    CONSTRAINT "michelin_awards_pkey" PRIMARY KEY ("restaurantId","year")
);

-- CreateIndex
CREATE UNIQUE INDEX "regions_name_key" ON "regions"("name");

-- CreateIndex
CREATE UNIQUE INDEX "provinces_name_key" ON "provinces"("name");

-- CreateIndex
CREATE UNIQUE INDEX "districts_provinceId_name_key" ON "districts"("provinceId", "name");

-- CreateIndex
CREATE UNIQUE INDEX "food_types_name_key" ON "food_types"("name");

-- CreateIndex
CREATE UNIQUE INDEX "restaurants_tatPlaceId_key" ON "restaurants"("tatPlaceId");

-- CreateIndex
CREATE INDEX "restaurants_postcode_idx" ON "restaurants"("postcode");

-- CreateIndex
CREATE INDEX "restaurants_nameTh_idx" ON "restaurants"("nameTh");

-- AddForeignKey
ALTER TABLE "provinces" ADD CONSTRAINT "provinces_regionId_fkey" FOREIGN KEY ("regionId") REFERENCES "regions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "districts" ADD CONSTRAINT "districts_provinceId_fkey" FOREIGN KEY ("provinceId") REFERENCES "provinces"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "restaurants" ADD CONSTRAINT "restaurants_districtId_fkey" FOREIGN KEY ("districtId") REFERENCES "districts"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "restaurant_food_types" ADD CONSTRAINT "restaurant_food_types_restaurantId_fkey" FOREIGN KEY ("restaurantId") REFERENCES "restaurants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "restaurant_food_types" ADD CONSTRAINT "restaurant_food_types_foodTypeId_fkey" FOREIGN KEY ("foodTypeId") REFERENCES "food_types"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "michelin_awards" ADD CONSTRAINT "michelin_awards_restaurantId_fkey" FOREIGN KEY ("restaurantId") REFERENCES "restaurants"("id") ON DELETE CASCADE ON UPDATE CASCADE;
