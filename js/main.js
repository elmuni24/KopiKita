(function ($) {
    "use strict";

    // Ganti nomor WhatsApp admin di sini (format internasional tanpa tanda +)
    var WHATSAPP_ADMIN = "6287830734620";
    var DISCOUNT_RATE = 0.20;
    var VOUCHER_STORAGE_KEY = "kopiKitaVoucherActive";

    function isVoucherActive() {
        return window.sessionStorage.getItem(VOUCHER_STORAGE_KEY) === "true";
    }

    function formatRupiah(angka) {
        return "Rp " + Number(angka).toLocaleString("id-ID");
    }

    function makeWhatsAppUrl(message) {
        return "https://wa.me/" + WHATSAPP_ADMIN + "?text=" + encodeURIComponent(message);
    }

    function setWhatsAppAction($container, message, label) {
        var $link = $('<a>')
            .attr({
                href: makeWhatsAppUrl(message),
                target: '_blank',
                rel: 'noopener noreferrer'
            })
            .addClass('btn btn-success fw-bold mt-2')
            .text(label);

        $container.empty()
            .text('Data siap diteruskan. Tekan tombol ini untuk membuka WhatsApp: ')
            .append($link)
            .fadeIn();
    }

    var toastTimer = null;
    function showToast(message) {
        var $toast = $('#kk-toast');
        if (!$toast.length) {
            $toast = $('<div id="kk-toast" class="kk-toast" role="status" aria-live="polite"></div>').appendTo('body');
        }
        $toast.text(message).addClass('show');
        clearTimeout(toastTimer);
        toastTimer = setTimeout(function () {
            $toast.removeClass('show');
        }, 3000);
    }

    $(document).ready(function () {
        // 1. Navbar glassmorphism saat scroll + dropdown submenu halus
        function handleNavbarScroll() {
            if ($(window).scrollTop() > 40) {
                $('.nav-bar').addClass('nav-scrolled');
            } else {
                $('.nav-bar').removeClass('nav-scrolled');
            }
        }
        handleNavbarScroll();
        $(window).on('scroll', handleNavbarScroll);

        function toggleNavbarMethod() {
            var $dropdown = $('.navbar .dropdown');
            $dropdown.off('mouseenter mouseleave');
            if ($(window).width() > 992) {
                $dropdown.on('mouseenter', function () {
                    $(this).addClass('show');
                    $(this).find('.dropdown-toggle').attr('aria-expanded', 'true');
                    $(this).find('.dropdown-menu').addClass('show');
                }).on('mouseleave', function () {
                    $(this).removeClass('show');
                    $(this).find('.dropdown-toggle').attr('aria-expanded', 'false');
                    $(this).find('.dropdown-menu').removeClass('show');
                });
            }
        }
        toggleNavbarMethod();
        $(window).on('resize', toggleNavbarMethod);

        // Smooth scroll dengan offset navbar mengambang untuk anchor #menu-section / #order-section / #order-form
        $('a[href^="#"]').not('[href="#"]').on('click', function (e) {
            var targetId = $(this).attr('href');
            var $target = $(targetId);
            if ($target.length) {
                e.preventDefault();
                var navbarCollapse = document.getElementById('navbarCollapse');
                if (navbarCollapse && navbarCollapse.classList.contains('show') && window.bootstrap) {
                    window.bootstrap.Collapse.getOrCreateInstance(navbarCollapse).hide();
                }
                $('html, body').animate({
                    scrollTop: $target.offset().top - 86
                }, 650, 'easeInOutExpo');
            }
        });

        // 2. Scroll Reveal Animation (halus, tidak berlebihan)
        var revealNodes = document.querySelectorAll('.kk-reveal');
        if ('IntersectionObserver' in window && revealNodes.length) {
            var observer = new IntersectionObserver(function (entries) {
                entries.forEach(function (entry, idx) {
                    if (entry.isIntersecting) {
                        setTimeout(function () {
                            entry.target.classList.add('is-visible');
                        }, Math.min(idx * 55, 200));
                        observer.unobserve(entry.target);
                    }
                });
            }, { threshold: 0.1 });

            revealNodes.forEach(function (node) {
                observer.observe(node);
            });
        } else {
            $('.kk-reveal').addClass('is-visible');
        }

        // 3. Filter Tab Menu (Semua / Hot Coffee / Ice Coffee)
        $('.menu-tab-btn').on('click', function () {
            var $btn = $(this);
            var filter = $btn.data('filter');
            $('.menu-tab-btn').removeClass('active');
            $btn.addClass('active');
            $('.menu-tab-btn').attr('aria-pressed', 'false');
            $btn.attr('aria-pressed', 'true');

            var $cols = $('.menu-column-anim');
            $cols.css({ opacity: 0, transform: 'translateY(8px)' });

            setTimeout(function () {
                if (filter === 'all') {
                    $cols.removeClass('menu-column-hidden col-lg-8 mx-auto').addClass('col-lg-6 px-lg-4');
                } else {
                    $cols.each(function () {
                        var $col = $(this);
                        if ($col.data('category') === filter) {
                            $col.removeClass('menu-column-hidden col-lg-6 px-lg-4').addClass('col-lg-8 mx-auto');
                        } else {
                            $col.addClass('menu-column-hidden');
                        }
                    });
                }
                requestAnimationFrame(function () {
                    var $visibleCols = $('.menu-column-anim:not(.menu-column-hidden)');
                    $visibleCols.find('.kk-reveal').addClass('is-visible');
                    $visibleCols.css({
                        opacity: 1,
                        transform: 'translateY(0)'
                    });
                });
            }, 140);
        });

        // 4. Hitung estimasi harga; diskon hanya berlaku bila voucher aktif
        function updateOrderSummary() {
            var $menu = $('#order-menu');
            var $qty = $('#order-qty');
            if (!$menu.length || !$qty.length) {
                return;
            }
            var unitPrice = parseInt($menu.find('option:selected').data('price'), 10) || 0;
            var qty = parseInt($qty.val(), 10) || 1;
            var normalTotal = unitPrice * qty;
            var voucherActive = isVoucherActive();
            var discountAmount = voucherActive ? Math.round(normalTotal * DISCOUNT_RATE) : 0;
            var finalTotal = normalTotal - discountAmount;

            $('#summary-normal').text(formatRupiah(normalTotal));
            $('#summary-discount').text(voucherActive ? "- " + formatRupiah(discountAmount) : "Tidak aktif");
            $('#summary-total').text(formatRupiah(finalTotal));
        }

        function updateVoucherStatus() {
            var $status = $('#voucher-status');
            if (!$status.length) {
                return;
            }

            var active = isVoucherActive();
            $status
                .removeClass('alert-warning alert-success')
                .addClass(active ? 'alert-success' : 'alert-warning')
                .text(active
                    ? 'Voucher 20% aktif untuk sesi browser ini. Harga promo berlaku saat checkout.'
                    : 'Voucher belum aktif. Pesanan akan memakai harga normal sampai voucher diklaim.');
        }

        if ($('#order-form').length) {
            var params = new URLSearchParams(window.location.search);
            var paramMenu = params.get('menu');
            var paramTemp = params.get('temp');
            var $matchingMenu = $('#order-menu option').filter(function () {
                return this.value === paramMenu;
            });
            var $matchingTemp = $('#order-temp option').filter(function () {
                return this.value === paramTemp;
            });
            if (paramMenu && $matchingMenu.length) {
                $('#order-menu').val(paramMenu);
            }
            if (paramTemp && $matchingTemp.length) {
                $('#order-temp').val(paramTemp);
            }
            if (paramMenu || paramTemp) {
                showToast('Menu ' + (paramMenu || '') + ' (' + (paramTemp || '') + ') sudah dipilih!');
            }
        }

        $('#order-menu, #order-qty').on('change', updateOrderSummary);
        updateVoucherStatus();
        updateOrderSummary();

        // 5. Klik baris menu kopi -> auto-pilih ke form order
        function selectMenuItem($card) {
            var menuVal = $card.data('menu');
            var tempVal = $card.data('temp');

            $('.menu-row-item').removeClass('menu-selected').attr('aria-pressed', 'false');
            $card.addClass('menu-selected').attr('aria-pressed', 'true');

            var $targetSec = $('#order-section').length ? $('#order-section') : ($('#order-form').length ? $('#order-form') : null);

            if ($targetSec && $targetSec.length) {
                $('#order-menu').val(menuVal);
                if (tempVal) {
                    $('#order-temp').val(tempVal);
                }
                updateOrderSummary();
                showToast('Dipilih: ' + menuVal + ' (' + (tempVal || 'Ice') + ') — lanjut isi detail pemesan!');

                $('html, body').animate({
                    scrollTop: $targetSec.offset().top - 86
                }, 650, 'easeInOutExpo', function () {
                    $('#order-name').focus();
                });
            } else {
                window.location.href = 'reservation.html?menu=' + encodeURIComponent(menuVal) + '&temp=' + encodeURIComponent(tempVal || 'Ice');
            }
        }

        $('.menu-row-item').on('click', function () {
            selectMenuItem($(this));
        }).on('keydown', function (e) {
            if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                selectMenuItem($(this));
            }
        });

        // 6. Submit form pemesanan -> tampilkan ringkasan dan tombol WhatsApp
        $('#order-form').on('submit', function (e) {
            e.preventDefault();
            var name = $.trim($('#order-name').val());
            var location = $.trim($('#order-location').val());
            var phone = $.trim($('#order-phone').val());
            var $selectedMenu = $('#order-menu option:selected');
            var menuName = $selectedMenu.val();
            var unitPrice = parseInt($selectedMenu.data('price'), 10) || 0;
            var temp = $('#order-temp').val();
            var sugar = $('#order-sugar').val();
            var qty = parseInt($('#order-qty').val(), 10) || 1;
            var payment = $('#order-payment').val() || 'Tunai (COD Kampus)';
            var notes = $.trim($('#order-notes').val());
            var voucherActive = isVoucherActive();

            var normalTotal = unitPrice * qty;
            var discountAmount = voucherActive ? Math.round(normalTotal * DISCOUNT_RATE) : 0;
            var finalTotal = normalTotal - discountAmount;

            var waLines = [
                "Halo Kopi Kita! Saya mau pesan:",
                "- Nama: " + name,
                "- Lokasi antar: " + location,
                "- WhatsApp pemesan: " + phone,
                "- Menu: " + menuName + " (" + temp + ", " + sugar + ")",
                "- Jumlah: " + qty + " cup",
                "- Pembayaran: " + payment,
                "- Voucher: " + (voucherActive ? "Aktif (diskon 20%)" : "Tidak aktif (harga normal)")
            ];

            if (notes) {
                waLines.push("- Catatan khusus: " + notes);
            }

            waLines.push("- Harga normal: " + formatRupiah(normalTotal));
            waLines.push(voucherActive
                ? "- Diskon voucher 20%: -" + formatRupiah(discountAmount)
                : "- Diskon voucher: Tidak aktif");
            waLines.push("- Total bayar: " + formatRupiah(finalTotal));

            var safeName = $('<div>').text(name).html();
            var safeLocation = $('<div>').text(location).html();
            var safePhone = $('<div>').text(phone).html();
            var safeMenu = $('<div>').text(menuName + " (" + temp + ", " + sugar + ")").html();
            var safePayment = $('<div>').text(payment).html();
            var safeNotes = notes ? $('<div>').text(notes).html() : '';

            var resultHtml = '<strong>Ringkasan Pesanan Siap Dikirim!</strong><br>' +
                'Pemesan: ' + safeName + ' (' + safeLocation + ')<br>' +
                'WhatsApp: ' + safePhone + '<br>' +
                'Pesanan: ' + qty + 'x ' + safeMenu + '<br>' +
                'Pembayaran: ' + safePayment + '<br>';

            if (safeNotes) {
                resultHtml += 'Catatan: <em>' + safeNotes + '</em><br>';
            }

            resultHtml += 'Voucher: ' + (voucherActive ? 'Aktif (diskon 20%)' : 'Belum aktif (harga normal)') + '<br>' +
                'Total Bayar: <strong>' + formatRupiah(finalTotal) + '</strong><br>';

            $('#order-result').html(resultHtml).append(
                $('<a>')
                    .attr({
                        href: makeWhatsAppUrl(waLines.join('\n')),
                        target: '_blank',
                        rel: 'noopener noreferrer'
                    })
                    .addClass('btn btn-sm btn-success mt-2 fw-bold')
                    .html('<i class="fab fa-whatsapp me-1" aria-hidden="true"></i>Buka WhatsApp Sekarang')
            ).fadeIn();

            showToast('Ringkasan siap. Tekan tombol WhatsApp untuk melanjutkan.');
        });

        // 7. Klaim voucher tanpa menyimpan atau mengirim alamat email
        $('#promo-form').on('submit', function (e) {
            e.preventDefault();
            var $form = $(this);
            var email = $.trim($form.find('#promo-email').val());
            if (!email || !$form.find('#promo-follow-confirm').is(':checked')) {
                return;
            }
            window.sessionStorage.setItem(VOUCHER_STORAGE_KEY, 'true');
            $form.find('#promo-email').val('');
            $('#promo-feedback')
                .text('Voucher 20% aktif untuk sesi ini. Email hanya formalitas dan tidak disimpan atau dikirim.')
                .fadeIn();
            $('#order-result').empty().hide();
            updateVoucherStatus();
            updateOrderSummary();
            showToast('Voucher 20% berhasil diaktifkan untuk sesi ini.');
        });

        // 8. Submit form saran & keluhan di footer
        $('#feedback-form').on('submit', function (e) {
            e.preventDefault();
            var feedback = $.trim($('#feedback-input').val());
            if (!feedback) {
                return;
            }
            setWhatsAppAction(
                $('#feedback-status'),
                'Halo Kopi Kita, saya ingin menyampaikan saran atau keluhan: ' + feedback,
                'Kirim lewat WhatsApp'
            );
            showToast('Masukan siap diteruskan lewat WhatsApp.');
        });

        // 9. Submit form halaman kontak
        $('#contact-form').on('submit', function (e) {
            e.preventDefault();
            var name = $.trim($('#contact-name').val());
            var email = $.trim($('#contact-email').val());
            var subject = $.trim($('#contact-subject').val());
            var message = $.trim($('#contact-message').val());
            var contactMessage = [
                'Halo Kopi Kita, saya ingin menghubungi tim.',
                'Nama: ' + name,
                'Email: ' + email,
                'Subjek: ' + subject,
                'Pesan: ' + message
            ].join('\n');

            setWhatsAppAction($('#contact-result'), contactMessage, 'Lanjutkan ke WhatsApp');
            showToast('Pesan siap diteruskan lewat WhatsApp.');
        });
    });

    // Back to top button
    $(window).scroll(function () {
        if ($(this).scrollTop() > 100) {
            $('.back-to-top').fadeIn('slow');
        } else {
            $('.back-to-top').fadeOut('slow');
        }
    });
    $('.back-to-top').click(function () {
        $('html, body').animate({scrollTop: 0}, 1200, 'easeInOutExpo');
        return false;
    });

    // Testimonials carousel
    if ($(".testimonial-carousel").length) {
        $(".testimonial-carousel").owlCarousel({
            autoplay: true,
            smartSpeed: 1200,
            margin: 24,
            dots: true,
            loop: true,
            center: true,
            responsive: {
                0:{
                    items:1
                },
                576:{
                    items:1
                },
                768:{
                    items:2
                },
                992:{
                    items:3
                }
            }
        });
    }

})(jQuery);
