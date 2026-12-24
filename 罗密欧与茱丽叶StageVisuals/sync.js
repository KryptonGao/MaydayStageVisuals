// 罗密欧与茱丽叶.mp3 — 时间以原音频起点为零。所有数值为视觉控制信号。
// 按音频时间直接采样，暂停、跳转或改变帧率时不累积误差。
(() => {
  'use strict';
  const duration = 200.76, bpm = 137, offset = 4.606, period = 60 / bpm;
  const seconds = beat => offset + beat * period;
  const sections = [0, ...Array.from({length: 14}, (_, i) => seconds(i * 32)), seconds(440), 199.65];
  const beats = Array.from({length: 450}, (_, i) => seconds(i - 10));
  const chars = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz-_';
  const values = text => Uint8Array.from(text, c => chars.indexOf(c));

  // 每个十六分音符存储估计的底鼓、军鼓强度和相对节拍的瞬态偏移，均为 6 位。
  const drums = values(
    "0Re00S0Yh00f00b00e00N00Z_0I00Q_0Q00Q0zN00c0hc00R00Y0sg_0X00a0_c00duol0Tc_0f00JyYj00J0_m00O0jq00Z00P0mo_7o0No0UX0QXq2" +
    "U0QN_IZ00fz0d00S0tb00S0bj00W00Y5je-0Z00Y0_X00Mqdj06Z_0h00N_Gb00Y0_W00Q0EY00Q00Q2xew0Q00RN_S00RsPgRXbl0b00cyTS00K0_Z0" +
    "0P8de00h00YGuZx0S00S0_S00WuUe06X_0b00Z_XS00U0_P00P1cc00d00a1xX_0P00NL_N00brce0cS_0Z00Z-JX00c0_Q00R0iX00T00Q0ZQy0N00S" +
    "0_L00YoWW0SQ_0Y00Y_0Y00Q0-b00J0Ag00h00c9jgy0X00a0_o10RY1q0Pcv0i00P_0h00b0_h00Q1kK00O00c0nb-0M00e0_K00Zlfb0TX_0U00axR" +
    "S00S0_U00STib00bUHW1Dbr0e0GeASj0Tbr0c6SX_GG00cz0X00X0_h00SU0f30abOZ8UUx0W00W0xh00T-0c00W_hX00Rx0Z00U0_b00c00XyJi0PcC" +
    "UW_0f00XN_e00Lt0g00W_0b00Nx0i00Z0_m00X00Ph3h01W1UX_0a00fQ_h00dS0b00bmdh00Sz0Z00Z2_j00b00XHTa05LMSW_0U00U0_c00W_0Y00f" +
    "dDc00Sx0d00Q0-b00Y00QpLb06bI0G_0P00RR_P00Xx0U00P_JQ00b-0d00b0_c00Y00Uv0d02WAWS_0T00O7_b00Ww0X00R_KU00Nn0a00Y4_c00Y00" +
    "bgRf00IkKb_0W00S9_W00cs0d00X_WU00h_0c00cH_b00a00Yn0h40XZSUI0Y00f2_Z0GWZOe5HW_0X00U02G00b8_b00X00eySc08P0WUz0N00YE_I0" +
    "0U_cQ00S_0Q00O0JB00Q2_b00b00XxMg00U0hP_0Z00XY_X00Yy0U00d_iU00g03F00TZ_e00W00XLbe50W0tKy0T00XX_P00U_0U00R_NU00Z00Y00Q" +
    "0_c00W00d_IZ60Z0aFw0T0HBV_N00cx0P0EG_MX00P00a00X0_c00W00S_MY07Z0dB_7K00Q9_S00Yw0K00T_TW00e00B00U0_j00a0ShxOa08Z0fL_0" +
    "Q00a7_I00Tw0O00S_FP00O00T00X8_P00Z00cXSU28U0iDw0R00PY_U00W_0c00W_TW00Y00T00aZ_b00X00esMW21X5bgQ0P00S8_P00Pz0NM0d_NQ0" +
    "0Q00O00S0_W00W00Y-0b00Q2TK_0M00N0_P00Q_9S00h_WU00P00Y00d0_e0TZ00Zv0g05S6fh_0Z0OKI_S00Tv0X02Xz9X00W0KL00UY_P00S00UZXY" +
    "25ZJbP_0I00e6_S00W_9W00X_Qb00c00J00S0_c00U00NZSY02cFRL_0X00S0_W00W_0Y00j_Qb00g0GS00Z0_b00f0EDz0g02U2qI_0P00U0_Q00d_0" +
    "T00Z_cQ00S00J00h0_j00Q00T_0g0Le9aP_0P00K0_U00az0S00WzNQ00Q0GF00b0_b00T0FS_0T03WBWGH0X00UY_S00fo2G00c_VP00Y00S00Y0_c0" +
    "0b00bGTZiBPLWWxEc0KNIMWF0PrJK20a00P00Ss0U00P3-Q00d00Q00S_0N00T_0b00Q2_j00Z00X00csKb00TA0U00aTug00P00W0JbO8Z00Wz0b50S" +
    "OPe00ibHb00b20b00XnGcB0Q9zq00c00Y00R_Mh00Yx0cE0S5zj00S00T00NrFb50OD0W00OA_g00T00TSEb_0R8Ka_0S60P9VU10IF0b00Q00N00Q-F" +
    "Y50O0NP00Z00X00T_FT00R_MK80XciL00Pj0g50S40U00T-0h00L6tN00W00Z00XxHWEKb_0X80X0_P00T00Y0WgD0g00XT2Y00f8_Z00a00bC0b_0b6" +
    "GT_0R10XN-b00Z00R10Zu0T00PE0S30U0_U00d00K04e_0l00b_0SlDSeib30K00O00c_0O00g00Z00i8_L00a00K-RU00L0aIz0S00a0_W00Y_TU0EN" +
    "_0K00O0NF00b0_X01O00X_Oe05U00I_0X00D0_X00S_0S0FQ_0T50Q00R00ec_W00T00B_UX00b0WKV0D00X0_U00Uv0U00U_HZ00i00S00W2_U00Z00" +
    "R_SW00bChW_0T00PD_b00XV0g00f_HU00Y00I00S0_Q00W00J_OZ0KZ00K_0S00e0_W00Xx0T00X_0X00Y00S00X8_c00U00W_Qh01e00Nv0S00i3_W0" +
    "0Zp0T00T_0P90Z00Z00aV_X00f00U_QX00U0YNn0Q00Q0_Q0GS_0Q00g_FS00Z00R00WL_X00c00b_Mi00f0TL-0L00T0_Q00a_0O00Q_0Q00N0Ib00Y" +
    "Q_S00O00e_0c00PdWZ_0G00N0_X00U_0S04X_MZ00W00c00W0_c00i0Hbw3q00WDdS-0I00U0_P00X_0U00X_0U00X0ID00Z0_h00b00b-Mb11WFdP_0" +
    "W00e0_X00W_0X00U_0aA0Y00a00R0_c00U00S_Sh00WHoW_0T00T0_Z00Na0T30W_LW00U00X00P0_X00Y0ML_TX00I1bKT0J00W0_N00S_OK00K_YS0" +
    "0X00g00Z0_g00U00a_0a07U5EL_0P00h0_U00Y_0S00a_0S00X00b00OK_Z00S00Q_IX00XGqL_0X00SN-U00cRNI00c_0Q00l00T00WMxe00e00bSai" +
    "N0WFba_0XT0Z0IM00St0g00S80S00U_0c00S0-Z00Y00a00b_0W00O_0e00eE_j00RA0U00RzFc00PE0f00YN_h00U00a00T_0S00b_0b00bY_b00Ry0" +
    "S70e90Y00Z_0Xh0U1_g00M00U90S_0UaFN_0T90WNvW00QA0T00X_0WA0We0PB0R5_e00P00fWEf_0UbEW_0SX0KqPL70W_CW00WM0Q00T_0Z00ZLmj0" +
    "0c00a0JZ_IU00e_0L00UqtPG0R_TZ00Y90a00O_0YI0L5TY00RB0d02Rz0b00XuHX0QPqHfE0U_0YjEXp0SG0a_IUa0SZ_QP0Yh0W00e_0W00R_aX00b" +
    "o_bd0fO0XX0Us0UA0YxSQa0UcnU70ih0SCOb_0bZHWtHWV0Mq8SA0e_LW40c20X00a-0X00U0_U00Y00S08Q_0NE1Ux0O90YDrb00T00c00Wr0W00RA0" +
    "R00U0_U00Z00P3lcx0S00U_9S00ZrIS00Wn0O00Y00T00Y_0Z50ON_b00R20e10X-0P6QS_0c40XZog30S30N00St0l00WK0W30QLvg00Z00bKVUu0XB" +
    "ZWw0Q0SPr4U00Fn0a00S00S00Xv0b00Z3tI00O00WDVbz0U0RM_0J40Ur0aU0U2LF30K30c00J_0UA0S0_W00d00LJVW_0db0Tw0WaIWcPWB0N61bB0e" +
    "m0U00Y_6h90U0_X00Yf0Ph0Z_0S71cnbQ10SraSD0Tn0X40jt0XT9T_AWH0M6_j70USIb40Uz0hDNSw9Q92QoYS00Qg0QC0Yg2G00T_0R00Z0Xj00XO0" +
    "R30Z_0fckc_0Y80S9_U00ZR0a00a_0h00ar0Z00S0_S00Zz0f50cmJX6uSs0X00U0_X00S_0a00J_CWE0W_0W30U5_e50g_0b4LZz0WClK_0WG0MQ_U0" +
    "0Nl0f30a_PX00K_0YY0Q4_Z40Y_0iV2W_0OGyb_0W30X0_c6Rbw0gGXP_0U00S_0a70P0_g00Yn0QF0Y_HSAsI_0T00ZM_b00ZuDZ60T_MX00R_IgF0X" +
    "R_U00S_KYV0Yc0YhnZ_0Y60Y9_Z00cxDbdQW_0Z00O_MK10b0_bV0M_0c23c_0U50U_ZZ00Qe_h00S_0dVOa_0S40Y_cS60c0_S00iw0bIRXnUb0FZv0" +
    "P40SeBS00U_0J9II_0F00d_0Q00Y8WZ00d_0g00RxJj0SR_0Z20Zb_X00Uo5Y00S_0c00Yb0U00a9_S00S_0b00WV5bbPRY0R10e0_b00cL3Z00X_0U0" +
    "0Rc0b00Y0-g00Rw0d00a_Cc1VN-0WE0TP_S00b_0b00T_IX00X_0a60X0_Q00Z_0f00T_0YiNY_0YF0XP_W00U_0b00Z_Ib00X_0c80h0sb00Tw0bE0b" +
    "s0g5VR_0Y60YAuW00Y_0g00f_0e00L_0Z10TLtW00RP0Z10e_0UKAR_0a10J6YU00Px0ZDKS_0e00U_9F00YdiS00b_0WIJXr0W0QScjK60Td_P00YU0" +
    "aR0cg0Y0JU_VUA0WN_h90gw0b00W_Jb00W_0Xl6b0RR00Z_GG00S90Z00UE0a40d0rQ00N00S00brGT04J_0N00ZZuS00X00T00esBX00cD0a00Z0zU0" +
    "0f00a9JYX0d0ce_0N00O0II00dvMF30Z10Z00Zo0UH0T0_S00Y60e00a_8X3Ta_0P00YjrU20Q60a60Nu0W00bE0S00O0lS00Z00Y5Jb_0S00P_Kj80X" +
    "p0N50hR0f50S60U00Nz0bB0Z0xK00T00iKQWn0M00c_JD00XlEB60STHD00P40U00Y_0SI0K0MT00S10dA0T_0Q1QW_0N00Mp2Ob0XMLJH0Tw0M00P_0" +
    "N00XSII00Yj0Y90Z-0Z00Z_KS00ZnYb60bv0cJ0bN0S90i_YL00cMzU90Zi7fXRexCec0WT1bc6ID6YI0btPN10T70c00Xu0P00T6_S00RB0Y30YT0UH" +
    "0m_0Y00i6zQ00QA0U00Qw0Z00W90R00W0_W00X00eEocu0e79c_HX00QTmQ0Iqr0U00QB0S00Tx0d10W2_e00R00RKmPq0ebTS_0X50YQvl00UE0R64Y" +
    "w0a00Z_0LF0W0sb00Xb0daRT_0b5TX_0Zn0MXCZ00Re0X00U20N00P_0PB0h4qI00d00SDdW_0QJ0N_0TA0ThANC0Ti0U00Z60h00Tv0f70P1yU00S80" +
    "L0Sf_0Zb4X_0QB0bQsW00Qx0bG0XH0Z00a_7b70T0-X00PoCf01oV0c53NedZ00h0vh00SR0b0Ijk0eD0SpPWH0M0_c00cmEc0Zgw0XA5Y_Jc80Uhca0" +
    "0fx0Kb0Q_0S00S00X00e0_g00X00Tt0d00U0mGr0X00M0_Z0Nq_0Y0Hc_0Q00b00W00b0_W00Q00dx0W00e0TM_0Q00W0_X00T_0P00U_0S80U00T00Y" +
    "T_c00a00W_IS00Z3fNr0T00OV_X00Xq0g00X_HQS0c00U00U7_Z00b00ImJW30W2WQm0Q00T0_W00W_0Z00c_4Z0Kg00R00g4_Z00a01WxEa00P0bN_0" +
    "W00L0_Z00b_0Y00L_UX7KZ00Tb9g0zX00X0OX80K0Hl0YUW0a0Oc0rQ0WcGQQ0HO00J00b00X00W00X00e00Z00q00Z00e00Z00Y00N00S00a00Y00Y0" +
    "0Y00X00S00b00T00R00Z00W00W00W00W"
  );

  // 每秒 25 组总能量与高频亮度，归一化后做线性插值。
  const levels = values(
    "0000000000011W3j4c4T3M5VDjEVFQHXHMHNIGHIGHFBEAC5C7EAF3HVIiHiGmEiDfEaDVBS9P9NAdCU9L7I6C6C9bBY7K5C4A4433325QAZAJAE8762" +
    "40304W8i7L4A4A67AUGTFIGTEJBDAE755033315G8I6842303E7c7O5C37335SAd8J5A5853463D4KBYDJHJLJLFNQPQPeQeQWSdTSRQUdWRVZVSUKWX" +
    "YnXnXmWhVfWgWfUdSZSWTfUfRRNMLOLPNiQaPTPTNVMQMKMYPgScRXTSTMSOQSQiRqSdRWQPQRRSVkXgWgXgVfVfVaUSTQTQUSVaTTRPQRQbSnRPNfO_" +
    "RySlUgSVPTNOLSJFHDIgO_RqRZSUQVQRQFTRVgSONMMFLBQaVdVUWUYSXQXZWeTiRhRYSoTjRbRQRQRSSfQSOrO_OlPaRaQPOMNONIOFQHRSUWUOUXSW" +
    "QSPWMTLdLaIIGAG9JQPhUbURVVVQVOVNUMTPRPQHSdUgTURaQhRpRYNKKCH4E7HaKbJPJWJeIYIVJ9MZQtS_TlSdRUROSLUfUYRWPVOLODTcWnX_awas" +
    "ZmYXWOVMTeSuUiUJQBPFPTPhOSLKKCJ7LUPkQaPWOWMSMQNOQPVXXNZJZVYUWRTNSaVpWbVUVMXMYibjbSZRYWWOVMUGTETBTGTJVNUbRZRTTVWpZ-X_" +
    "WuVrVtWnVgTVSZSQTRUQWRaZbVYZYXWWURTYTVUYWYTKQGQUQcSmVcWRYUZOaNaQXLVCUFTPVKVGUGRIRLSdRVNIL9KEOdVeVTVMUOTQRLMELGQcRlUd" +
    "WMVGUJUOVgXhWTTGRAPTThXaWaYZZUZObNaKZFZIaJcSeQcJbGbGaSbeZQXLWLWLYgaaZMYKZNaPdVdQdTeWdQdVeOcNccdSdSfYeSddeddWdgeXdXfd" +
    "eWfefsdtbrYpXjXhWaVWXTZMcTghiXhQeMcMdMdHbEaFaGbUcpelgfgUfPgPeIcDaBaAbQbjZcXWWRXQZQaKXEXAW7WXXoUlRbPVQSRQSKRHTDUBXebp" +
    "adZaYVXXXUZRcPgOkMkZjuiphghVhRgPeNcPaIbCaUblYeVbUXTYUZUTSSSQSKTVVqUsTnSfSZTZTRRLRHRJTYYlYaXTYUYUZOZNZKbIcIaaasancddW" +
    "dQfLeJcHcDcDdTgifZdUbUYUWSULSHRCRDSgUqTpTeUZVZYWZQZMZGZEbddhbZYTWRVRVOWLXOaMaMbkcueogafXeVbSWPUNUHVKZjbhaaZXYZXZXYUQ" +
    "SPSJTNVmWsWoVgUXVWVRTKTHTFUQXkWcVWVTUSUQUOWMZObNbWasbqcjcYaVYTXQVLXIXGaWeifZeVdVdSeUcPZIZDYCYcboajZcZXXRWTXOWKWCXCaY" +
    "dndfcZaWXXWTWNWMYNZNZcYrYoahZYWTVTTNRISGUCYaelecdVcSbRbQbJaDZAXAYcYqUjRfPaOTPUOPNKOGQGVaajaeYaWYUWUUUSWPaObMaganajcY" +
    "cSZQYPWIWIXGYGaebiZaXUWVVWVUUNSKSGTIUiUkScQWPUQRSPSKRGSDUIYgbkabZVYTYUYRYMZMcNdNfhgkhhibhXfVcTZPXOWKWRameqfofjgbgZjf" +
    "iahYgagjgbfjepdldrd_duehgSiPjXlnkZgMfSepgvhNiCjJlLkWkgjvj_kskqjqhafUeXcZcoakXMUCV6Y5dYinjbjSjZjkisfecJZAYhb_cPbEc6d6" +
    "dXfkhXeFcZd_eleKeOfVhUfZfWgHiSlNjIiYfZdPdFeBfRghbSWJTAR7TNVIWAX6b1eWgheQaNYIViUsVHV6WCY8aOcibVZFY9Y7ZDZJbIeZgXfedWdI" +
    "fmf_fkhPhCeHeOdOeheeaKZCbIeKiEi7h7hChBhdjehSdob_bicLcGeVfMfQfffodZZIYGZRaMcNeQhWhPgegahUkNjOjajciZhYhGgKffdZaTYVWEXI" +
    "ZSbYd_ezetglhZfLeGcBa9a9a0a2a3bAdcdjcQbGb7bAeHk7oFpLpKmejNhUgNdFdZdfcBc5e4hNkim_l-lolwmvmUkChDd5cGeddXbEZ6YeY_ZbaKcR" +
    "dHcMahYfTMRDQ7RMWhcKjJnNnQnimMnQlWitivfLc6b6cBebgjfObCYGXKWRVIU5S0R2VWbicNbBb7a3bGcOcNdTeNedencPaEaGcGePgUjXmanSmemi" +
    "mUmlouoyqfpEnAoBoApcplnSlLjEgAiTjRhGfJdKbgcmaUYLWHVEULUEUMVOXQajfredcabgacafZcafeeebelehgdhihZibighPiEhKfRhmgkcgbha_" +
    "a-beYTYOZQcafdgogpfkebeXeRdMeMfNfLigjdgSfaddcHbOdigcjwj_ktmdnNnQnImImGkEjHiOhYhmeaaJX9W7XaanZXaacjdeesg_f-ewdtdfdQcK" +
    "b9c5cDdcegdsd_dedNcLdLfTjZkYjphVfUgvgohWhXgYgSe7dFfggmeZaKYjYYZAX1X7XVZRbjcZZKX9VDUpVwXSZXcSfmk_kvivhtgqfgfKfChPkVjW" +
    "iniUkSnSmNmUjIhHgRfNfbjmkUjLjKmFoTpKnCmAkAjXjjhYcIYIWoXxZHaDbHdLeRhihdfQeLdDdGeRfQjOkKjUimi-j_ksktlZkMjQjViNhcfmbYYT" +
    "XJV8WHU9Q1P7QLUkZvYdWbWPWXWvYZZCaMaPaablZRYEYBZacPe6eBgRgQdbcRdHfgh_jthYfDdHcPaEbechcKbCcNfYiNhAeDeDdCccbZWGU6T6VVYF" +
    "Z5YAZOZKYXYjURSDS7X7aBcAfFjJiIhcfXfFgTdte_gZeHfKiUjOlikcfLcBYIYUbVZKY7X1YNcedVbIaBaHYrY_YeZIbFcHgehdeJcBc8dXhPj8nFpP" +
    "mNjigeeUeOcRcSfHhEjKlElPmfkVfRcCbPdjfZeXbkaacaglhXgLfNfUfWfQfVgVhSjamnnkngnanRnNmHnHpQqOrausvqvqt-sutdtSqTnQmNnToQmK" +
    "lIlEnTrtuzwuvtvovptpsnsjsgresZrTpRnYmTlgloiefZecegfdfVfLhPkUnbquqpplodnanVnTmPmMnGoRqmohldjXiWjYiWiYhUhMink_lxktjwip" +
    "ighWgTfLfChUlnmlmhlflclflakXkYjWhhg_fsfsf_fkipifhXhTgTgcihfTdPcLdMgkj_lwltkqksjqipjojnklmmnnmtlpkxjvkpgfaaXYVcVcWYYQ" +
    "ZLbUgokykninfiejifmToVoUoUomqoqdnXmUmamamVmXkVjQjfijdkbgaebcbVbRZRXLXHbhfmgehaiZjZmUnRnTmvo_plpuonqdtiunvWtTsYrQsUsW" +
    "pmo_oxpqrnswqtpqnplqlpllljlelbmYmXkXkZkXmqqrrhpepdpembkZjYjZiekdnikejhibjfnopYmTlSlQmcnZmOkJhGhKmlq_qurqspsoslsgrcpb" +
    "nZljj_g-frfvgojnkmjlinighbiahafZgTjclpnlogoXnanWnPmOjQiPilgmdfadXZWaVcVaYmd_hslmptqtrqrmtkuhvawXwXwXwowuvpsoqpntlfie" +
    "hnhpjslpqutsvowiwjxewZufuctYulvpukslqjmhjdgggfjnmfriunvjultlucvfxZySzTzQ-f-fzZzYxWwcwcwawbxgzb-f-u_q_j_c-f_j_f_j-gza" +
    "ycynx_wuvivTwqw_wuwtxnzo-r-nz_x_usripWnTnUqlt_u-ttuqtruguOtJuQuWslqnoMpPqQrKsKqCo6mBmJlclrjnfUcFcDggjqkgkqlknhntmgiL" +
    "f8fei-kTlEm8oBpSqlpcnLmAk9kFl9mBoIqPnYljiJhNiVhyhqgedgdeecgXjllilhlekNkHkKjYhzi_krkikWkOjOiThMhShWghghgnilfOdCcLdvfw" +
    "hJj8nTpOoYnUmJnOmImXmUkFiOhMf8eZfleSbFZ7ZBdHf8i9kAl9lannm_k-mvlojejIjLiOiej_m-mrksjshngTgAhGkTkPjbiUiGkdk_jqjNgKgQhN" +
    "hFiekpibgRfDeEdLd8c2c9eYhejXjNiEhFgjiUiBhHiIjPmgodmJlBlHoRpEpGoNoLnJmflWkNiRhOkLnJnTnPoXpipqnamKlNmxo_odmImMmRkVlplm" +
    "kdjTkNkFkGkPmYoWqftovtvbuNrAqBoGnGnMoLmPlimZnUmYkWjOhQfPeXeegihpfbeVdXcbdccVcBb2aDcZgkhShMhOiKiHjIhQgVhXhbkmlXkIlDnA" +
    "oMnMmTnYodmjkfhKhLiMhQhWgQeTeheigqkokZjxk_kokRjDhAhIgLhijijRiOiPjOkQkOkSkhldmnosoomgkhiehoidjikdljkjjmjhkuk-m_nzl_jr" +
    "jphahlksjghegggahWfQeQdMdJfagmfqfmehd_etgbhTkVlMocrgrRpFnClElckajNlTlWkikalWpcqrq-oUlBkAi7hAhii_ixitjvktkeiEjKkMlRmj" +
    "nfmIjBiij_lYo8q4q5qFraqikOgLfbgKiJjIlXncmTljkYkMkPiOjYmEn9mGm9nGqeqeodnYjGgGgBf7fEgFgNhigfeMdCdXeygfhLiLlLnIqkp_npms" +
    "lrnVpFp6qBsKrOphnZlUlOjejukSiJhMgAeHgihohWiJjnlwmHj5h7gfh_hjgYgNiFjKkSlJlFkLkRkenmmgkRiFgAhAhGiIkamVkYjjkPlon_nhoNoF" +
    "mJjDi9hVihhbfZebd-dobpamajczeiiZkVlUmOm7kKkVlHmEnFpTrjrUqHoAnPpdqDrNtYtTrhpTpIsQsKsIrFqDoLoFm8mcmnjehQgBfXhhiOkPlSmV" +
    "nqo_m-mvmsjfiIj7i7hDhUhnk_kvjojgjVjWjZiJigjsklkflSlVkHjKhSfOdQeRfPhhgheVeQeQeVeWeRfAg7iWkekQjEgEeYdZaPZSZaabcbfiidiL" +
    "jElXnXqBq4rBsIrNoflakwm_mjnOnImIlGj8jOmgmbkTjFhLhniZiOiWiUicjhhbfaejeohkkfnPpHpFoIpgqdpYoVnIoFqPrGsOuSuWvnwpxmxvwtxZ" +
    "ySxUvVvRvSuNuJuGsGsKuhwzxwxrwnvountktgtcvawYwUuVsZqTmYjqeiaaZbYbXZWVWPYPdQjVnrnrnmnimfndnWmQmMmLmSonnfmZkViVjbjYjTkS" +
    "lNmcq-r_ptovmjkbfTbLaJZGaQhlkjkckYkdkhkflakXjhklktirhrgrg_jkjdiaiWiRkblfjTiJgEgJhkg_fserepdqeoflhhhiiljjjjhqgwffdcdm" +
    "abYVWcWlWmVfWVZObXhtmsolqeoambnjmZoSoSnTnjpjpfobnZmdmclbkajTjPkejlfjefefhjjakVjPhKgMhiighafaeYeaeZhZiWkwn_pnppqbqaqi" +
    "rfrTqQpYoWpUrjp_o_ouoppiqvqzqvrqrpqqpnojoinemeljitfceUgpk_nonpnlnnldjWiUhYgXhfknkvkplmllnsoamUjXiTkjmijbhVfGfLkiqxqy" +
    "qsqpqrpqormtmumsmun_l_luksjlkqjpipiqivjnmbnbobqYrbtstlrlqlpmqfrXrYsesWpPmLhIcSaMcIgNkGnbqvukvYxXyXzcyazb-n_f_Z_a_c-o" +
    "zfyQvMsMqXqjnqlwkxnrqesVrTrZsVtYvpxfwavjwouyuxqpokoknanapYqgrbrisTuItGtRtVtfvmvhvjykzlzw-s-izcyYyUzNzFyJyOwJtculvgwg" +
    "vbtfxZxWwfvyryqhpRmMlImEpVtquzutupsqqorjresbtYuXuVsUoQkMhPglhofedecgbgbYbWdehzltoyotpqprprqcqWqVpWpTnVojnjkeiahYiZmg" +
    "lgkljgifiliphoglfcgagXgVfTdMdWhpimhohshrhrhkfaguj_knllmtmqm_l_lokhiaivj_kskkiUgPeaf_jumsovqrrpsktevbvavXsXpenahRbOZK" +
    "YSZmYeWYVYWYXdaacVdWfZjwpvpxrqttq_pwnkmblXlZmenongoeoaoYncldkXkbkVkVjlj_j-irhlglgmgjfvg_hljpkjjkhkhihghbhcjYjYkklwmu" +
    "myo_qqsjtcsescrQrVqeo-n_nvoxqjqynwmnmkmimimendmfmglfjhiohdhsl_onomoipponmjnZoUnsn_lllqlomilbndoTmWjWhRiXlbnOlOmKmDne" +
    "r-rysrtpupwpwnwjvgueuduZtXqUnNmUouqypwownxnvoqpmqksjucukuvtlspsqtvwiwewhvksXnTjLfPcPbSYcYUaObIeQinoytsvpxnynzozgzbya" +
    "wZxaykybyVyTyOxOvKsJoamknoshwdzb_e_c_v_l_gyhxhwlyxyoyhyawRvSuMtNtgwl-e_U_U_b_Y_W_j_Z_R_Q_P_W_h_V_U_T_T_V_W-b_a_V_d_s" +
    "_o_j_c_d_g_Y_Z_g_Z_W_S-OzSyPySzSyVxPvEtIwgwtvrrpolphqboZpWqUoQqQqfpYnRlMlJkJjJjEiFhKiLkRkImZnXnMpGpDnBnBlEkdjdhPfHcG" +
    "ZEXFVAT8S9R8QTSNSESAT7V7XFX4X1Z2b6gbjdiNiFiDjBjHj9i6hHfCfWgOgSiehPgJgEhAgAg9hEieiZgKeEeCeBgDg7h7h6hBlfn_ovoqoqnpopoj" +
    "mgkakblhmgkUiQgMgLiLjGjIkMlLmSmLmalZiLgIfCe8fAe9fKihiVhHhBg8gAfBe4c7a4ZDaWZ7X3X5X1Z8d9b1b2d0dEigkWiIhCg8e9dCa6Y8ZHaE" +
    "eDi7kLncoNpGpEn7lDjEjOljmQmPoUnJmRoQoRpepPoToknlkiicgXeUdSdPeNfMfVimhVfLdFdDfGiDk9kHlDlSlWhPikiVhJkDl9l7k8j8jWkmiUgI" +
    "gDgBhFi8i3g5f5eWgVf9e5e3f2iLk6k1j1i2kZmikLiFhAiBlJo9m8kEjCiJgCf7hXhUfJgIeAe7dAeEgfiehHgFhIiOkhlMkUmXlPlTjTgWeXechZoe" +
    "pVnNmLnLoiqaqNpFoAn8o9n6kDjLjDlFn7n3l5l3mIqdqRpFoBmAqZtXtHrDq7q9q9q3p8rMqFtBu4t2r4s2vTwbwKvCv9uFubuOrEpDqDrGsBu4wKxN" +
    "xMwkxnvguZtUvWwXwWvkuWsRuKuEtMsMqGsLtBrFrMrDqdsosmqloindmcnUkSjRjOlTomoboXoWpRqRsOrMqJpKoOqlrorhraqUpTpPnMlJkElUnmng" +
    "nXnVmWlZlWkSjMhJhbjvkqkmlekckbjUjSkMmJpgskrZqVoRmRlTmQlMlMnLnXohocqaqUpQoPmNlNmKlHlXnmncnZnVnTnbolnpmmlfmgowpvoonkmc" +
    "ldlYkSjRjNjXkolelXlTlUnWqXrTqSqNqbtmufuZsVqVoXnSlSlNlPnhpfoWmRmRlOnPmMlLkJjHjgjnjkgefZgXjXjPiKhIhKiijfiZhWgQgRiUkVkT" +
    "kSmPpXriqgsasWpXpVmTlTlRlSnjphoYoWpRpXqWpRmRkUjSlen-owpqoqonpkpfpcpapZrcseqapXnWncnamXlSlSlQoiqkphraqXpXpSnOnPoMpRql" +
    "qfpYoTnUnUoTnRmRmMmPmnnnnnnfodpaqWqPpOoKoQqkpdoWnTnQnVnWlRkSjOkSnomnnlodnXoYoZnTmSmRnbppqfqbqYqZrfsWqRpVnTlTlTjSiSjT" +
    "lgpdqQoJmJlHlhognQlIkGjDlFlCkJlYoDpFqDq8pXoFqQsbrNoGnDmDmiohoKmCl9k6kCj8jBmMp8pBpCn9mUmDnJocqOpFnGlClRmhkRjLkNlVqQtM" +
    "uHuHvLwhymyexbwvxyxfxWxVyZxgwYuPuKuLvJwLyhyyzvyrxsxnxmwlwkvkvkvjtltktksqsytjqjplninekbjcjblbnapkrksksjqVqQpNnKlKkJlO" +
    "njnhmclXjRiUkalZlVlTkUmvm_ktkvkukflZlWkQkLiOlkmflckZkckgkdlalalhkbihgjfpg_hkjhjXgReLeJhYjbkOjKjIjIkflsisfteqdsctdtet" +
    "goiskumvkoiRgKbbamWZUUUSUTWTaTaTbSfnkknmoioimajVjdlWlPkNkPlcmomfkVjPjOlTmcoiqZqVpaplljhefcgdhYhUhSfNeLfdioimhifYdVcT" +
    "bYbRdReegvipgpglhajkmipToTpUqPtRsgq_r-qxrosmstssrsrqrprlphoeodndnglmlqmhnyrytosmrmptnjkXlTmVmemfodoknildkXmdoZnVlUkU" +
    "kWocmUjPgJfHifnwpuqqrpsprpqlqgpgqjqmrsp_n_mulqkkkjjiihijjflYnWnWnYoVrdsgrescrZugxXyVyZxVvVsTlKiWiagbhfgcgViHlTnnppqo" +
    "rqsstpwnxhwauWvWyfzj-XzWyiwguQrMpQncoboXrXtUsasktbtttksdreresdwrydycyfwlvbuPpHoSrTrYtZvbvauXvaxmxaxWwTwSxdygzVzUzUzM" +
    "zJzOzKzVzSzSybxUwQwKwPyQyMydxzwwuhuLuItFs8sHvkw_wsyryrxqxoxkvitcrdpamXjchghYhdiigaeWdYeafdgXhShUlYpZqbqerfrfrYtTtQsP" +
    "sOrPrdqlnckWiTiPkVmUnUmYmVofprngoZnWmRlUlWjNgNeNfhhphhhjhjhghfhXisk_lmmgkrish_i_jnnholn_mxlrlnlckXimj_lqokrrssuoujug" +
    "ucsaqZpUoXognbjPdNbLbgdmdebgbjbhcbcce-iqlhnqqtrssvq_owpopdoUnYoZokpimYiWhZjolvlvmnmnmpmsktfvd_crdqhkhqhqhsh_jmlmjmin" +
    "iiifjfiehYgUfWhegffpi_julgnVnZoToNpXqbpxq_qvrvumvtuuvruqurtprmrlrkqfqgqdocnmmxn-qzrnqjppollfiYiTjlk_nvqfqboemXkinamR" +
    "kQjMiNlYpSrLtFuEuMxky_yuyrxqwrvsupunujvhviuhrkpgmWmioynvmslululkmenZpXrUsZtouhujvdwVyUyUxOvNtdohllhefeeheehejZiZlqpf" +
    "rdscrfphnomvrstnszrsrvtsukuhthsjsksoqjmakUkjlooXrMrStKuQuhtSpYm-nupxttvkvmwswqvftKqJpVsHuKwJwNxXyRyZxgvUtOrGqOsbuWvO" +
    "xLyL-P-RzNyVwXuQvcvgtbuZvUvTxZxXxcxbwWxUxPwTtYqLqRrerPppo_pworkojukqkoljlbnZobplphplo_lzjtgtfrebdJdQecdabRaVc-fzgihR" +
    "gGdOeXfYdPghhedRdtdlcId5c2bVbLcQffeScWdZeSfKfNedgbfSgYktl_kujqjkjPiFjKlMkJgNflg_jwjtjijOhHeJeLe9cSdfcQcHb8bFeegggceZ" +
    "difjfYcVbObFa7a9a6aHaIaJbVfieTdEeCgNfZeTePghg_fmfZfWhdilh_ggfKfGgDhCiZjhfMbBa9aGdYeWeXfQfEhbhbfRdOcNbgbgbTcQdQeUggjn" +
    "iTgGf9eCfHeIfHiKjJjViZhKhPhlggeLcIbRaHZ7aadldYbNbsdygui_iuiuirifhRdRbva_YsWmVPVBWNYGcchigMeAd7dPfYiDjDlRmSlTkMlQmRkI" +
    "hOfKa8YAY9ZOdtf_eseugyhshceHfIhJfMhggUePdIbCbCeDg4gChFiKjhhbcSbQdMgXisjskpkokmlrnmmeopn_mhoUnRmcmVmZkRiFgQhfhZidgXeS" +
    "cJYAUEO8JGGMEIE4F5EIECDBDGCQBJADA6A5969B8A512Q4s8u9SD6F1G0G1F3E2C1B5B9B9CADAD5D4D4D6C9B5A2A3929282817262626050303020" +
    "1010100000000000000000000000000000000000000000000000000000000000"
  );

  const hits = [], times = [];
  for (let i = 0; i < drums.length; i += 3) {
    const t = seconds(i / 12 - 10) + (drums[i + 2] / 63 - .5) * .064;
    times.push(t);
    if (Math.max(drums[i], drums[i + 1]) >= 43) hits.push(t);
  }

  function sample(t) {
    const beat = Math.round((t - offset) / period * 1e9) / 1e9;
    const index = Math.floor(beat);
    const phase = beat - index;
    const pos = Math.max(0, Math.min(levels.length / 2 - 1.001, t * 25));
    const i = Math.floor(pos), f = pos - i;
    const interp = j => (levels[j] * (1 - f) + levels[j + 2] * f) / 63;
    let kick = 0, snare = 0;
    const k = Math.floor(4 * (beat + 10));
    for (let j = Math.max(0, k - 5); j <= Math.min(k + 1, times.length - 1); j++) {
      const dt = t - times[j];
      if (dt < -.016) continue;
      const attack = Math.min(1, 1 + dt / .016) / 63;
      kick = Math.max(kick, drums[j * 3] * attack * Math.exp(-Math.max(0, dt) * 11));
      snare = Math.max(snare, drums[j * 3 + 1] * attack * Math.exp(-Math.max(0, dt) * 14));
    }
    const pulse = index < -10 || index >= 440 ? 0 : Math.exp(-phase * 5.6);
    return {beat, phase, kick, snare, energy: interp(2 * i), high: interp(2 * i + 1), pulse};
  }
  window.SONG_SYNC = {duration, bpm, offset, sections, beats, hits, sample};
})();
