/*
  # Fix Security and Performance Issues
  
  1. Performance Improvements
    - Add indexes for all unindexed foreign keys to improve query performance
    - These indexes will speed up JOIN operations and foreign key lookups
  
  2. RLS Policy Optimization
    - Wrap auth.uid() calls with (select auth.uid()) to prevent re-evaluation per row
    - This significantly improves query performance at scale
    - Applies to all tables with user-scoped RLS policies
  
  3. Tables Affected
    - profiles, breeds, animals, paddocks, paddock_assignments
    - ration_ingredients, rations, ration_components
    - paddock_feeding_records, vaccines, vaccination_records, weight_records
*/

-- ============================================================================
-- PART 1: Add Indexes for Foreign Keys
-- ============================================================================

-- Breeds table
CREATE INDEX IF NOT EXISTS idx_breeds_user_id ON public.breeds(user_id);

-- Animals table
CREATE INDEX IF NOT EXISTS idx_animals_breed_id ON public.animals(breed_id);

-- CMS Menus table
CREATE INDEX IF NOT EXISTS idx_cms_menus_page_id ON public.cms_menus(page_id);

-- Paddock Feeding Records table
CREATE INDEX IF NOT EXISTS idx_paddock_feeding_records_ration_id ON public.paddock_feeding_records(ration_id);
CREATE INDEX IF NOT EXISTS idx_paddock_feeding_records_user_id ON public.paddock_feeding_records(user_id);

-- Paddocks table
CREATE INDEX IF NOT EXISTS idx_paddocks_user_id ON public.paddocks(user_id);

-- Ration Components table
CREATE INDEX IF NOT EXISTS idx_ration_components_ingredient_id ON public.ration_components(ingredient_id);
CREATE INDEX IF NOT EXISTS idx_ration_components_ration_id ON public.ration_components(ration_id);

-- Ration Ingredients table
CREATE INDEX IF NOT EXISTS idx_ration_ingredients_user_id ON public.ration_ingredients(user_id);

-- Rations table
CREATE INDEX IF NOT EXISTS idx_rations_user_id ON public.rations(user_id);

-- Vaccination Records table
CREATE INDEX IF NOT EXISTS idx_vaccination_records_paddock_id ON public.vaccination_records(paddock_id);
CREATE INDEX IF NOT EXISTS idx_vaccination_records_user_id ON public.vaccination_records(user_id);
CREATE INDEX IF NOT EXISTS idx_vaccination_records_vaccine_id ON public.vaccination_records(vaccine_id);

-- Vaccines table
CREATE INDEX IF NOT EXISTS idx_vaccines_user_id ON public.vaccines(user_id);

-- ============================================================================
-- PART 2: Optimize RLS Policies - Profiles Table
-- ============================================================================

DROP POLICY IF EXISTS "Users can view own profile" ON public.profiles;
DROP POLICY IF EXISTS "Users can update own profile" ON public.profiles;
DROP POLICY IF EXISTS "Users can insert own profile" ON public.profiles;

CREATE POLICY "Users can view own profile"
  ON public.profiles FOR SELECT
  TO authenticated
  USING ((select auth.uid()) = id);

CREATE POLICY "Users can update own profile"
  ON public.profiles FOR UPDATE
  TO authenticated
  USING ((select auth.uid()) = id)
  WITH CHECK ((select auth.uid()) = id);

CREATE POLICY "Users can insert own profile"
  ON public.profiles FOR INSERT
  TO authenticated
  WITH CHECK ((select auth.uid()) = id);

-- ============================================================================
-- PART 3: Optimize RLS Policies - Breeds Table
-- ============================================================================

DROP POLICY IF EXISTS "Users can view own breeds" ON public.breeds;
DROP POLICY IF EXISTS "Users can insert own breeds" ON public.breeds;
DROP POLICY IF EXISTS "Users can update own breeds" ON public.breeds;
DROP POLICY IF EXISTS "Users can delete own breeds" ON public.breeds;

CREATE POLICY "Users can view own breeds"
  ON public.breeds FOR SELECT
  TO authenticated
  USING ((select auth.uid()) = user_id);

CREATE POLICY "Users can insert own breeds"
  ON public.breeds FOR INSERT
  TO authenticated
  WITH CHECK ((select auth.uid()) = user_id);

CREATE POLICY "Users can update own breeds"
  ON public.breeds FOR UPDATE
  TO authenticated
  USING ((select auth.uid()) = user_id)
  WITH CHECK ((select auth.uid()) = user_id);

CREATE POLICY "Users can delete own breeds"
  ON public.breeds FOR DELETE
  TO authenticated
  USING ((select auth.uid()) = user_id);

-- ============================================================================
-- PART 4: Optimize RLS Policies - Animals Table
-- ============================================================================

DROP POLICY IF EXISTS "Users can view own animals" ON public.animals;
DROP POLICY IF EXISTS "Users can insert own animals" ON public.animals;
DROP POLICY IF EXISTS "Users can update own animals" ON public.animals;
DROP POLICY IF EXISTS "Users can delete own animals" ON public.animals;

CREATE POLICY "Users can view own animals"
  ON public.animals FOR SELECT
  TO authenticated
  USING ((select auth.uid()) = user_id);

CREATE POLICY "Users can insert own animals"
  ON public.animals FOR INSERT
  TO authenticated
  WITH CHECK ((select auth.uid()) = user_id);

CREATE POLICY "Users can update own animals"
  ON public.animals FOR UPDATE
  TO authenticated
  USING ((select auth.uid()) = user_id)
  WITH CHECK ((select auth.uid()) = user_id);

CREATE POLICY "Users can delete own animals"
  ON public.animals FOR DELETE
  TO authenticated
  USING ((select auth.uid()) = user_id);

-- ============================================================================
-- PART 5: Optimize RLS Policies - Paddocks Table
-- ============================================================================

DROP POLICY IF EXISTS "Users can view own paddocks" ON public.paddocks;
DROP POLICY IF EXISTS "Users can insert own paddocks" ON public.paddocks;
DROP POLICY IF EXISTS "Users can update own paddocks" ON public.paddocks;
DROP POLICY IF EXISTS "Users can delete own paddocks" ON public.paddocks;

CREATE POLICY "Users can view own paddocks"
  ON public.paddocks FOR SELECT
  TO authenticated
  USING ((select auth.uid()) = user_id);

CREATE POLICY "Users can insert own paddocks"
  ON public.paddocks FOR INSERT
  TO authenticated
  WITH CHECK ((select auth.uid()) = user_id);

CREATE POLICY "Users can update own paddocks"
  ON public.paddocks FOR UPDATE
  TO authenticated
  USING ((select auth.uid()) = user_id)
  WITH CHECK ((select auth.uid()) = user_id);

CREATE POLICY "Users can delete own paddocks"
  ON public.paddocks FOR DELETE
  TO authenticated
  USING ((select auth.uid()) = user_id);

-- ============================================================================
-- PART 6: Optimize RLS Policies - Paddock Assignments Table
-- ============================================================================

DROP POLICY IF EXISTS "Users can view paddock assignments for own animals" ON public.paddock_assignments;
DROP POLICY IF EXISTS "Users can insert paddock assignments for own animals" ON public.paddock_assignments;
DROP POLICY IF EXISTS "Users can update paddock assignments for own animals" ON public.paddock_assignments;
DROP POLICY IF EXISTS "Users can delete paddock assignments for own animals" ON public.paddock_assignments;

CREATE POLICY "Users can view paddock assignments for own animals"
  ON public.paddock_assignments FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.animals
      WHERE animals.id = paddock_assignments.animal_id
      AND animals.user_id = (select auth.uid())
    )
  );

CREATE POLICY "Users can insert paddock assignments for own animals"
  ON public.paddock_assignments FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.animals
      WHERE animals.id = paddock_assignments.animal_id
      AND animals.user_id = (select auth.uid())
    )
  );

CREATE POLICY "Users can update paddock assignments for own animals"
  ON public.paddock_assignments FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.animals
      WHERE animals.id = paddock_assignments.animal_id
      AND animals.user_id = (select auth.uid())
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.animals
      WHERE animals.id = paddock_assignments.animal_id
      AND animals.user_id = (select auth.uid())
    )
  );

CREATE POLICY "Users can delete paddock assignments for own animals"
  ON public.paddock_assignments FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.animals
      WHERE animals.id = paddock_assignments.animal_id
      AND animals.user_id = (select auth.uid())
    )
  );

-- ============================================================================
-- PART 7: Optimize RLS Policies - Ration Ingredients Table
-- ============================================================================

DROP POLICY IF EXISTS "Users can view own ingredients" ON public.ration_ingredients;
DROP POLICY IF EXISTS "Users can insert own ingredients" ON public.ration_ingredients;
DROP POLICY IF EXISTS "Users can update own ingredients" ON public.ration_ingredients;
DROP POLICY IF EXISTS "Users can delete own ingredients" ON public.ration_ingredients;

CREATE POLICY "Users can view own ingredients"
  ON public.ration_ingredients FOR SELECT
  TO authenticated
  USING ((select auth.uid()) = user_id);

CREATE POLICY "Users can insert own ingredients"
  ON public.ration_ingredients FOR INSERT
  TO authenticated
  WITH CHECK ((select auth.uid()) = user_id);

CREATE POLICY "Users can update own ingredients"
  ON public.ration_ingredients FOR UPDATE
  TO authenticated
  USING ((select auth.uid()) = user_id)
  WITH CHECK ((select auth.uid()) = user_id);

CREATE POLICY "Users can delete own ingredients"
  ON public.ration_ingredients FOR DELETE
  TO authenticated
  USING ((select auth.uid()) = user_id);

-- ============================================================================
-- PART 8: Optimize RLS Policies - Rations Table
-- ============================================================================

DROP POLICY IF EXISTS "Users can view own rations" ON public.rations;
DROP POLICY IF EXISTS "Users can insert own rations" ON public.rations;
DROP POLICY IF EXISTS "Users can update own rations" ON public.rations;
DROP POLICY IF EXISTS "Users can delete own rations" ON public.rations;

CREATE POLICY "Users can view own rations"
  ON public.rations FOR SELECT
  TO authenticated
  USING ((select auth.uid()) = user_id);

CREATE POLICY "Users can insert own rations"
  ON public.rations FOR INSERT
  TO authenticated
  WITH CHECK ((select auth.uid()) = user_id);

CREATE POLICY "Users can update own rations"
  ON public.rations FOR UPDATE
  TO authenticated
  USING ((select auth.uid()) = user_id)
  WITH CHECK ((select auth.uid()) = user_id);

CREATE POLICY "Users can delete own rations"
  ON public.rations FOR DELETE
  TO authenticated
  USING ((select auth.uid()) = user_id);

-- ============================================================================
-- PART 9: Optimize RLS Policies - Ration Components Table
-- ============================================================================

DROP POLICY IF EXISTS "Users can view ration components for own rations" ON public.ration_components;
DROP POLICY IF EXISTS "Users can insert ration components for own rations" ON public.ration_components;
DROP POLICY IF EXISTS "Users can update ration components for own rations" ON public.ration_components;
DROP POLICY IF EXISTS "Users can delete ration components for own rations" ON public.ration_components;

CREATE POLICY "Users can view ration components for own rations"
  ON public.ration_components FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.rations
      WHERE rations.id = ration_components.ration_id
      AND rations.user_id = (select auth.uid())
    )
  );

CREATE POLICY "Users can insert ration components for own rations"
  ON public.ration_components FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.rations
      WHERE rations.id = ration_components.ration_id
      AND rations.user_id = (select auth.uid())
    )
  );

CREATE POLICY "Users can update ration components for own rations"
  ON public.ration_components FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.rations
      WHERE rations.id = ration_components.ration_id
      AND rations.user_id = (select auth.uid())
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.rations
      WHERE rations.id = ration_components.ration_id
      AND rations.user_id = (select auth.uid())
    )
  );

CREATE POLICY "Users can delete ration components for own rations"
  ON public.ration_components FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.rations
      WHERE rations.id = ration_components.ration_id
      AND rations.user_id = (select auth.uid())
    )
  );

-- ============================================================================
-- PART 10: Optimize RLS Policies - Paddock Feeding Records Table
-- ============================================================================

DROP POLICY IF EXISTS "Users can view own feeding records" ON public.paddock_feeding_records;
DROP POLICY IF EXISTS "Users can insert own feeding records" ON public.paddock_feeding_records;
DROP POLICY IF EXISTS "Users can update own feeding records" ON public.paddock_feeding_records;
DROP POLICY IF EXISTS "Users can delete own feeding records" ON public.paddock_feeding_records;

CREATE POLICY "Users can view own feeding records"
  ON public.paddock_feeding_records FOR SELECT
  TO authenticated
  USING ((select auth.uid()) = user_id);

CREATE POLICY "Users can insert own feeding records"
  ON public.paddock_feeding_records FOR INSERT
  TO authenticated
  WITH CHECK ((select auth.uid()) = user_id);

CREATE POLICY "Users can update own feeding records"
  ON public.paddock_feeding_records FOR UPDATE
  TO authenticated
  USING ((select auth.uid()) = user_id)
  WITH CHECK ((select auth.uid()) = user_id);

CREATE POLICY "Users can delete own feeding records"
  ON public.paddock_feeding_records FOR DELETE
  TO authenticated
  USING ((select auth.uid()) = user_id);

-- ============================================================================
-- PART 11: Optimize RLS Policies - Vaccines Table
-- ============================================================================

DROP POLICY IF EXISTS "Users can view own vaccines" ON public.vaccines;
DROP POLICY IF EXISTS "Users can insert own vaccines" ON public.vaccines;
DROP POLICY IF EXISTS "Users can update own vaccines" ON public.vaccines;
DROP POLICY IF EXISTS "Users can delete own vaccines" ON public.vaccines;

CREATE POLICY "Users can view own vaccines"
  ON public.vaccines FOR SELECT
  TO authenticated
  USING ((select auth.uid()) = user_id);

CREATE POLICY "Users can insert own vaccines"
  ON public.vaccines FOR INSERT
  TO authenticated
  WITH CHECK ((select auth.uid()) = user_id);

CREATE POLICY "Users can update own vaccines"
  ON public.vaccines FOR UPDATE
  TO authenticated
  USING ((select auth.uid()) = user_id)
  WITH CHECK ((select auth.uid()) = user_id);

CREATE POLICY "Users can delete own vaccines"
  ON public.vaccines FOR DELETE
  TO authenticated
  USING ((select auth.uid()) = user_id);

-- ============================================================================
-- PART 12: Optimize RLS Policies - Vaccination Records Table
-- ============================================================================

DROP POLICY IF EXISTS "Users can view own vaccination records" ON public.vaccination_records;
DROP POLICY IF EXISTS "Users can insert own vaccination records" ON public.vaccination_records;
DROP POLICY IF EXISTS "Users can update own vaccination records" ON public.vaccination_records;
DROP POLICY IF EXISTS "Users can delete own vaccination records" ON public.vaccination_records;

CREATE POLICY "Users can view own vaccination records"
  ON public.vaccination_records FOR SELECT
  TO authenticated
  USING ((select auth.uid()) = user_id);

CREATE POLICY "Users can insert own vaccination records"
  ON public.vaccination_records FOR INSERT
  TO authenticated
  WITH CHECK ((select auth.uid()) = user_id);

CREATE POLICY "Users can update own vaccination records"
  ON public.vaccination_records FOR UPDATE
  TO authenticated
  USING ((select auth.uid()) = user_id)
  WITH CHECK ((select auth.uid()) = user_id);

CREATE POLICY "Users can delete own vaccination records"
  ON public.vaccination_records FOR DELETE
  TO authenticated
  USING ((select auth.uid()) = user_id);

-- ============================================================================
-- PART 13: Optimize RLS Policies - Weight Records Table
-- ============================================================================

DROP POLICY IF EXISTS "Users can view weight records for own animals" ON public.weight_records;
DROP POLICY IF EXISTS "Users can insert weight records for own animals" ON public.weight_records;
DROP POLICY IF EXISTS "Users can update weight records for own animals" ON public.weight_records;
DROP POLICY IF EXISTS "Users can delete weight records for own animals" ON public.weight_records;

CREATE POLICY "Users can view weight records for own animals"
  ON public.weight_records FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.animals
      WHERE animals.id = weight_records.animal_id
      AND animals.user_id = (select auth.uid())
    )
  );

CREATE POLICY "Users can insert weight records for own animals"
  ON public.weight_records FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.animals
      WHERE animals.id = weight_records.animal_id
      AND animals.user_id = (select auth.uid())
    )
  );

CREATE POLICY "Users can update weight records for own animals"
  ON public.weight_records FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.animals
      WHERE animals.id = weight_records.animal_id
      AND animals.user_id = (select auth.uid())
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.animals
      WHERE animals.id = weight_records.animal_id
      AND animals.user_id = (select auth.uid())
    )
  );

CREATE POLICY "Users can delete weight records for own animals"
  ON public.weight_records FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.animals
      WHERE animals.id = weight_records.animal_id
      AND animals.user_id = (select auth.uid())
    )
  );