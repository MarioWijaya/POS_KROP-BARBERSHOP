-- Override komisi per layanan/produk (sasaran_id), selaras pola fn_set_mode_komisi.
CREATE OR REPLACE FUNCTION public.fn_set_komisi_sasaran(
  p_jenis public.jenis_komisi,
  p_sasaran_id uuid,
  p_mode public.mode_komisi,
  p_berlaku_mulai date,
  p_nilai numeric,
  p_label text DEFAULT NULL
)
RETURNS numeric
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_nominal numeric;
  v_persen numeric;
BEGIN
  IF NOT public.fn_is_pemilik() THEN
    RAISE EXCEPTION 'Hanya pemilik yang dapat mengubah aturan komisi';
  END IF;

  IF p_sasaran_id IS NULL THEN
    RAISE EXCEPTION 'sasaran_id wajib untuk override komisi';
  END IF;

  IF p_nilai < 0 THEN
    RAISE EXCEPTION 'Nilai komisi tidak boleh negatif';
  END IF;

  IF p_mode = 'persen' AND p_nilai > 100 THEN
    RAISE EXCEPTION 'Persen tidak boleh lebih dari 100';
  END IF;

  IF p_jenis = 'produk' AND NOT EXISTS (SELECT 1 FROM public.produk p WHERE p.id = p_sasaran_id) THEN
    RAISE EXCEPTION 'Produk tidak ditemukan';
  END IF;

  IF p_jenis = 'layanan' AND NOT EXISTS (SELECT 1 FROM public.layanan l WHERE l.id = p_sasaran_id) THEN
    RAISE EXCEPTION 'Layanan tidak ditemukan';
  END IF;

  v_nominal := CASE WHEN p_mode = 'nominal' THEN p_nilai ELSE NULL END;
  v_persen := CASE WHEN p_mode = 'persen' THEN p_nilai ELSE NULL END;

  UPDATE public.aturan_komisi a
  SET berlaku_sampai = (p_berlaku_mulai - 1)
  WHERE a.jenis = p_jenis
    AND a.sasaran_id = p_sasaran_id
    AND a.berlaku_mulai < p_berlaku_mulai
    AND (a.berlaku_sampai IS NULL OR a.berlaku_sampai >= p_berlaku_mulai);

  INSERT INTO public.aturan_komisi (
    jenis,
    sasaran_id,
    mode,
    nominal,
    persen,
    berlaku_mulai,
    label,
    dicatat_oleh,
    perlu_review
  )
  VALUES (
    p_jenis,
    p_sasaran_id,
    p_mode,
    v_nominal,
    v_persen,
    p_berlaku_mulai,
    COALESCE(NULLIF(trim(p_label), ''), 'Override'),
    v_uid,
    false
  );

  RETURN p_nilai;
END;
$$;

REVOKE ALL ON FUNCTION public.fn_set_komisi_sasaran(
  public.jenis_komisi,
  uuid,
  public.mode_komisi,
  date,
  numeric,
  text
) FROM PUBLIC;

GRANT EXECUTE ON FUNCTION public.fn_set_komisi_sasaran(
  public.jenis_komisi,
  uuid,
  public.mode_komisi,
  date,
  numeric,
  text
) TO authenticated;
