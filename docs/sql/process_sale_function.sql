-- ============================================
-- FUNCIÓN ATÓMICA PARA PROCESAR VENTAS
-- Ejecuta esto en Supabase SQL Editor
-- ============================================
-- Esta función maneja las 3 operaciones en una sola transacción:
-- 1. Crear la venta (sales)
-- 2. Insertar los items (sale_items)
-- 3. Actualizar el stock (products)
-- Si cualquier paso falla, TODO se revierte automáticamente.
-- El FOR UPDATE bloquea cada fila de producto durante la transacción
-- para evitar race conditions en ventas concurrentes.

CREATE OR REPLACE FUNCTION process_sale(
  p_total         DECIMAL,
  p_payment_method TEXT,
  p_items         JSONB
)
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_sale_id        UUID;
  v_item           JSONB;
  v_product_stock  INTEGER;
  v_new_stock      INTEGER;
  v_product_name   TEXT;
BEGIN
  -- Validaciones básicas
  IF p_total <= 0 THEN
    RAISE EXCEPTION 'El total de la venta debe ser mayor a 0';
  END IF;

  IF jsonb_array_length(p_items) = 0 THEN
    RAISE EXCEPTION 'La venta debe tener al menos un producto';
  END IF;

  -- 1. Crear registro de venta
  INSERT INTO public.sales (total, status, payment_method)
  VALUES (p_total, 'completed', p_payment_method)
  RETURNING id INTO v_sale_id;

  -- 2. Procesar cada item
  FOR v_item IN SELECT * FROM jsonb_array_elements(p_items)
  LOOP
    v_product_name := v_item->>'product_name';

    -- Bloquear la fila del producto para evitar race conditions
    SELECT stock INTO v_product_stock
    FROM public.products
    WHERE id = (v_item->>'product_id')::UUID
    FOR UPDATE;

    IF NOT FOUND THEN
      RAISE EXCEPTION 'Producto no encontrado: %', v_product_name;
    END IF;

    v_new_stock := v_product_stock - (v_item->>'quantity')::INTEGER;

    IF v_new_stock < 0 THEN
      RAISE EXCEPTION 'Stock insuficiente para "%". Disponible: %, solicitado: %',
        v_product_name,
        v_product_stock,
        (v_item->>'quantity')::INTEGER;
    END IF;

    -- Insertar item de venta
    INSERT INTO public.sale_items (
      sale_id,
      product_id,
      product_name,
      product_sku,
      quantity,
      unit_price,
      subtotal,
      category
    ) VALUES (
      v_sale_id,
      (v_item->>'product_id')::UUID,
      v_product_name,
      v_item->>'product_sku',
      (v_item->>'quantity')::INTEGER,
      (v_item->>'unit_price')::DECIMAL,
      (v_item->>'subtotal')::DECIMAL,
      v_item->>'category'
    );

    -- Actualizar stock del producto
    UPDATE public.products
    SET
      stock      = v_new_stock,
      active     = CASE WHEN v_new_stock = 0 THEN false ELSE active END,
      updated_at = now()
    WHERE id = (v_item->>'product_id')::UUID;

  END LOOP;

  RETURN json_build_object('sale_id', v_sale_id, 'success', true);

EXCEPTION
  WHEN OTHERS THEN
    -- El RAISE re-lanza el error y PostgreSQL revierte toda la transacción
    RAISE;
END;
$$;
