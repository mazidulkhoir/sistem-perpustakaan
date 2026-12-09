from datetime import datetime, timedelta
from functools import wraps
from flask import Flask, render_template, request, redirect, url_for, session, flash

app = Flask(__name__)
app.secret_key = "kunci-rahasia-perpus-kampus"

TARIF_DENDA_PER_HARI = 200
MAKS_BUKU_AKTIF = 2
DURASI_PINJAM_HARI = 7

ADMINS = {
    "admin": {
        "password": "123",
        "nama": "Admin Perpus",
        "role": "admin",
    }
}


DATA_BUKU = [
    {
        "id": 1,
        "judul": "Pemrograman Berorientasi Objek dengan Python",
        "penulis": "Budi Raharjo",
        "penerbit": "Informatika",
        "kategori": "Pemrograman",
        "stok": 4,
    },
    {
        "id": 2,
        "judul": "Sistem Basis Data & SQL Modern",
        "penulis": "Abdul Kadir",
        "penerbit": "Andi Publisher",
        "kategori": "Basis Data",
        "stok": 2,
    },
    {
        "id": 3,
        "judul": "Algoritma dan Struktur Data",
        "penulis": "Rinaldi Munir",
        "penerbit": "Informatika",
        "kategori": "Algoritma",
        "stok": 1,
    },
    {
        "id": 4,
        "judul": "Rekayasa Perangkat Lunak Terstruktur",
        "penulis": "Roger S. Pressman",
        "penerbit": "McGraw-Hill",
        "kategori": "RPL",
        "stok": 4,
    },
]

DATA_TRANSAKSI = [
    {
        "id": 101,
        "nomor_induk": "60225051",
        "buku_id": 1,
        "tanggal_pinjam": "2026-12-01",
        "tanggal_jatuh_tempo": "2026-12-08",
        "tanggal_kembali": None,
        "status": "dipinjam",
        "denda": 0,
    },
    {
        "id": 102,
        "nomor_induk": "19850412",
        "buku_id": 2,
        "tanggal_pinjam": "2026-11-20",
        "tanggal_jatuh_tempo": "2026-11-27",
        "tanggal_kembali": None,
        "status": "dipinjam",
        "denda": 0,
    },
]


def _cari_buku(buku_id):
    return next((b for b in DATA_BUKU if b["id"] == buku_id), None)


def _hitung_denda(jatuh_tempo_str, tanggal_acuan_str="2026-12-08"):
    jatuh_tempo = datetime.strptime(jatuh_tempo_str, "%Y-%m-%d").date()
    acuan = datetime.strptime(tanggal_acuan_str, "%Y-%m-%d").date()
    selisih_hari = (acuan - jatuh_tempo).days
    hari_terlambat = max(0, selisih_hari)
    return hari_terlambat, hari_terlambat * TARIF_DENDA_PER_HARI


def _hitung_pinjaman_aktif_anggota(nomor_induk):
    return [
        t for t in DATA_TRANSAKSI
        if t["nomor_induk"] == nomor_induk and t["status"] == "dipinjam"
    ]


def role_required(*roles):
    def decorator(f):
        @wraps(f)
        def wrapper(*args, **kwargs):
            if not session.get("role"):
                flash("Silakan login terlebih dahulu.", "warning")
                return redirect(url_for("login"))
            if roles and session.get("role") not in roles:
                flash("Anda tidak memiliki hak akses ke halaman ini.", "danger")
                return render_template("401.html"), 401
            return f(*args, **kwargs)
        return wrapper
    return decorator


@app.route("/")
def index():
    search = request.args.get("q", "").strip()
    selected_kategori = request.args.get("kategori", "").strip()

    categories = sorted({b["kategori"] for b in DATA_BUKU})

    filtered_books = DATA_BUKU
    if search:
        q_lower = search.lower()
        filtered_books = [
            b for b in filtered_books
            if q_lower in b["judul"].lower()
            or q_lower in b["penulis"].lower()
            or q_lower in b["penerbit"].lower()
            or q_lower in b["kategori"].lower()
        ]
    if selected_kategori:
        filtered_books = [
            b for b in filtered_books if b["kategori"] == selected_kategori
        ]

    total_buku = len(DATA_BUKU)
    total_tersedia = sum(b["stok"] for b in DATA_BUKU)
    total_peminjaman_aktif = sum(1 for t in DATA_TRANSAKSI if t["status"] == "dipinjam")

    return render_template(
        "index.html",
        books=filtered_books,
        categories=categories,
        search=search,
        selected_kategori=selected_kategori,
        total_buku=total_buku,
        total_tersedia=total_tersedia,
        total_anggota=len(DATA_ANGGOTA),
        total_peminjaman_aktif=total_peminjaman_aktif,
        is_logged_in=bool(session.get("role")),
        user_role=session.get("role"),
        user_nama=session.get("nama"),
    )


@app.route("/login", methods=["GET", "POST"])
def login():
    if request.method == "POST":
        mode = request.form.get("mode", "anggota").strip()

        if mode == "admin":
            username = request.form.get("username", "").strip()
            password = request.form.get("password", "")
            admin = ADMINS.get(username)
            if admin and admin["password"] == password:
                session.clear()
                session["is_logged_in"] = True
                session["user_id"] = username
                session["username"] = admin["nama"]
                session["nama"] = admin["nama"]
                session["role"] = "admin"
                flash(f"Berhasil login sebagai {admin['nama']}!", "success")
                return redirect(url_for("dashboard"))
            flash("Username atau password admin tidak valid.", "danger")
        else:
            nomor_induk = request.form.get("nomor_induk", "").strip()
            anggota = DATA_ANGGOTA.get(nomor_induk)
            if anggota and anggota["aktif"]:
                session.clear()
                session["is_logged_in"] = True
                session["user_id"] = anggota["nomor_induk"]
                session["username"] = anggota["nama"]
                session["nama"] = anggota["nama"]
                session["jenis_anggota"] = anggota["jenis"]
                session["role"] = "anggota"
                flash(
                    f"Login berhasil sebagai {anggota['nama']} ({anggota['jenis']} - {anggota['nomor_induk']}).",
                    "success",
                )
                return redirect(url_for("portal_anggota"))
            flash("NIM/NIP tidak ditemukan atau status keanggotaan tidak aktif.", "danger")

    return render_template("auth/login.html")


@app.route("/logout")
def logout():
    session.clear()
    flash("Anda telah keluar dari sesi.", "info")
    return redirect(url_for("index"))


@app.route("/portal")
@role_required("anggota")
def portal_anggota():
    nomor_induk = session["user_id"]
    anggota = DATA_ANGGOTA.get(nomor_induk)
    today_str = "2026-12-08"

    pinjaman_saya = []
    for t in DATA_TRANSAKSI:
        if t["nomor_induk"] == nomor_induk:
            buku = _cari_buku(t["buku_id"])
            hari_telat, estimasi_denda = _hitung_denda(t["tanggal_jatuh_tempo"], today_str)
            pinjaman_saya.append({
                **t,
                "judul_buku": buku["judul"] if buku else f"Buku #{t['buku_id']}",
                "penulis_buku": buku["penulis"] if buku else "-",
                "hari_telat": hari_telat if t["status"] == "dipinjam" else 0,
                "estimasi_denda": estimasi_denda if t["status"] == "dipinjam" else t["denda"],
            })

    aktif_count = sum(1 for p in pinjaman_saya if p["status"] == "dipinjam")

    return render_template(
        "anggota/portal.html",
        anggota=anggota,
        books=DATA_BUKU,
        loans=pinjaman_saya,
        aktif_count=aktif_count,
        maks_buku=MAKS_BUKU_AKTIF,
        durasi_hari=DURASI_PINJAM_HARI,
        tarif_denda=TARIF_DENDA_PER_HARI,
    )


@app.route("/pinjam", methods=["POST"])
@role_required("anggota")
def pinjam_buku():
    nomor_induk = session["user_id"]
    buku_id = request.form.get("buku_id", type=int)

    aktif = _hitung_pinjaman_aktif_anggota(nomor_induk)
    if len(aktif) >= MAKS_BUKU_AKTIF:
        flash(f"Batas maksimal {MAKS_BUKU_AKTIF} buku aktif tercapai. Kembalikan buku terlebih dahulu.", "danger")
        return redirect(url_for("portal_anggota"))

    if any(t["buku_id"] == buku_id for t in aktif):
        flash("Anda sedang meminjam judul buku yang sama.", "warning")
        return redirect(url_for("portal_anggota"))

    buku = _cari_buku(buku_id)
    if not buku:
        flash("Buku tidak ditemukan.", "danger")
        return redirect(url_for("portal_anggota"))

    if buku["stok"] <= 0:
        flash(f"Stok buku '{buku['judul']}' sedang habis.", "danger")
        return redirect(url_for("portal_anggota"))

    tgl_pinjam = datetime.strptime("2026-12-08", "%Y-%m-%d").date()
    tgl_jatuh_tempo = tgl_pinjam + timedelta(days=DURASI_PINJAM_HARI)

    buku["stok"] -= 1
    new_id = max((t["id"] for t in DATA_TRANSAKSI), default=100) + 1
    DATA_TRANSAKSI.append({
        "id": new_id,
        "nomor_induk": nomor_induk,
        "buku_id": buku["id"],
        "tanggal_pinjam": tgl_pinjam.isoformat(),
        "tanggal_jatuh_tempo": tgl_jatuh_tempo.isoformat(),
        "tanggal_kembali": None,
        "status": "dipinjam",
        "denda": 0,
    })

    flash(
        f"Berhasil meminjam '{buku['judul']}'. Jatuh tempo: {tgl_jatuh_tempo.isoformat()}.",
        "success",
    )
    return redirect(url_for("portal_anggota"))


@app.route("/kembalikan/<int:transaksi_id>", methods=["POST"])
@role_required("anggota", "admin")
def kembalikan_buku(transaksi_id):
    transaksi = next((t for t in DATA_TRANSAKSI if t["id"] == transaksi_id), None)
    if not transaksi:
        flash("Transaksi tidak ditemukan.", "danger")
        return redirect(url_for("portal_anggota") if session.get("role") == "anggota" else url_for("dashboard"))

    if session.get("role") == "anggota" and transaksi["nomor_induk"] != session.get("user_id"):
        return render_template("401.html"), 401

    if transaksi["status"] == "selesai":
        flash("Buku pada transaksi ini sudah dikembalikan.", "info")
        return redirect(url_for("portal_anggota") if session.get("role") == "anggota" else url_for("dashboard"))

    today_str = "2026-12-08"
    hari_telat, denda = _hitung_denda(transaksi["tanggal_jatuh_tempo"], today_str)

    transaksi["status"] = "selesai"
    transaksi["tanggal_kembali"] = today_str
    transaksi["denda"] = denda

    buku = _cari_buku(transaksi["buku_id"])
    if buku:
        buku["stok"] += 1

    if denda > 0:
        flash(
            f"Buku dikembalikan terlambat {hari_telat} hari. Denda: Rp{denda:,}.".replace(",", "."),
            "warning",
        )
    else:
        flash("Buku berhasil dikembalikan tepat waktu. Stok telah diperbarui.", "success")

    if session.get("role") == "anggota":
        return redirect(url_for("portal_anggota"))
    return redirect(url_for("dashboard"))


@app.route("/dashboard")
@role_required("admin")
def dashboard():
    total_buku = len(DATA_BUKU)
    total_stok_eksemplar = sum(b["stok"] for b in DATA_BUKU)
    total_bersedia = sum(1 for b in DATA_BUKU if b["stok"] > 0)
    low_stock_books = [b for b in DATA_BUKU if b["stok"] <= 2]

    today_str = "2026-12-08"
    aktif_loans = [t for t in DATA_TRANSAKSI if t["status"] == "dipinjam"]
    overdue_count = sum(
        1 for t in aktif_loans if t["tanggal_jatuh_tempo"] < today_str
    )

    recent_loans = []
    for t in reversed(DATA_TRANSAKSI[-5:]):
        anggota = DATA_ANGGOTA.get(t["nomor_induk"], {})
        buku = _cari_buku(t["buku_id"])
        recent_loans.append({
            "id": t["id"],
            "anggota": {
                "nama": anggota.get("nama", t["nomor_induk"]),
                "jenis_label": anggota.get("jenis", "Anggota"),
                "nomor_induk": t["nomor_induk"],
            },
            "loan_details": [{"book": {"judul": buku["judul"] if buku else "-"}}],
            "tanggal_jatuh_tempo": t["tanggal_jatuh_tempo"],
            "status": t["status"],
        })

    return render_template(
        "dashboard.html",
        total_buku=total_buku,
        total_stok_eksemplar=total_stok_eksemplar,
        total_anggota=len(DATA_ANGGOTA),
        total_peminjaman_aktif=len(aktif_loans),
        overdue_count=overdue_count,
        total_bersedia=total_bersedia,
        recent_loans=recent_loans,
        low_stock_books=low_stock_books,
        today=today_str,
    )


@app.route("/buku")
@role_required("admin")
def buku_list():
    flash("Halaman kelola buku siap dihubungkan ke database.", "info")
    return redirect(url_for("dashboard"))


@app.route("/buku/tambah")
@role_required("admin")
def buku_tambah():
    flash("Form tambah buku siap dihubungkan ke model Buku.", "info")
    return redirect(url_for("dashboard"))


@app.route("/anggota")
@role_required("admin")
def anggota_list():
    flash("Halaman kelola anggota siap dihubungkan ke model Anggota.", "info")
    return redirect(url_for("dashboard"))


@app.route("/anggota/tambah")
@role_required("admin")
def anggota_tambah():
    flash("Form tambah anggota siap dihubungkan ke model Mahasiswa/Dosen.", "info")
    return redirect(url_for("dashboard"))


@app.route("/peminjaman")
@role_required("admin")
def peminjaman_list():
    flash("Halaman daftar peminjaman siap dihubungkan ke model Peminjaman.", "info")
    return redirect(url_for("dashboard"))


@app.route("/peminjaman/tambah")
@role_required("admin")
def peminjaman_tambah():
    flash("Form peminjaman baru siap dihubungkan ke model Peminjaman.", "info")
    return redirect(url_for("dashboard"))


@app.route("/pengembalian")
@role_required("admin")
def pengembalian_list():
    flash("Halaman pengembalian siap dihubungkan ke model Pengembalian.", "info")
    return redirect(url_for("dashboard"))


@app.route("/riwayat")
@role_required("admin")
def riwayat_page():
    flash("Halaman riwayat transaksi siap ditampilkan.", "info")
    return redirect(url_for("dashboard"))


@app.errorhandler(404)
def page_not_found(e):
    return render_template("404.html"), 404


if __name__ == "__main__":
    app.run(debug=True, port=5000)
