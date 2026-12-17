// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com> · SPDX-License-Identifier: MIT
// §RVT-ROUNDTRIP-B B8: the buildingSMART 22-character IFC GlobalId from a 128-bit Guid. Pure maths, no Revit reference (tested on Linux).
using System;
namespace RvtDelta.Revit
{
    public static class IfcGuid
    {
        const string Chars = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz_$";
        public static string FromGuid(Guid g)
        {
            var b = g.ToByteArray();   // .NET order: first 3 groups little-endian; the IFC value is the big-endian 128-bit number
            byte[] n = { b[3], b[2], b[1], b[0], b[5], b[4], b[7], b[6], b[8], b[9], b[10], b[11], b[12], b[13], b[14], b[15] };
            var v = new System.Numerics.BigInteger(n, isUnsigned: true, isBigEndian: true); var c = new char[22];
            for (int i = 21; i >= 0; i--) { c[i] = Chars[(int)(v & 63)]; v >>= 6; }   // 22 chars: 2 bits + 21 x 6 bits, most significant first
            return new string(c);
        }
    }
}
