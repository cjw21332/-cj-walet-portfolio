"""Packs a stop's shape for the web. Neighbouring numbers are alike, so every column is stored as differences, low bytes first
and then high bytes: gzip gets that to about half the size of the plain arrays. src/scene/unpack.ts reads it back, exactly."""
import gzip
import numpy as np


def column(values, kind):
    d = np.diff(np.asarray(values).astype('i8'), prepend=0)
    if kind == '<u2': d = d.astype('<i2').astype('i8')  # differences wrap around at 65536, like the numbers themselves
    return ((d << 1) ^ (d >> 63)).astype(kind).view('u1').reshape(-1, np.dtype(kind).itemsize).T.tobytes()  # sign moved to the lowest bit


def pack(verts, indices):
    """verts: rows of x, y, z, u, v as 16-bit whole numbers. indices: three per triangle."""
    return gzip.compress(b''.join(column(c, '<u2') for c in verts.T) + column(indices, '<u4'), 9, mtime=0)
