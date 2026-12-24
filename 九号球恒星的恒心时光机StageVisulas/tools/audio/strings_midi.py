# /// script
# requires-python = ">=3.12,<3.13"
# dependencies = ["mido==1.3.3","numpy==2.5.5","scipy==1.18.1","soundfile==0.14.0"]
# ///
"""Export an editable score with one bar of pickup, starting at show beat 200."""

from pathlib import Path

from mido import Message, MetaMessage, MidiFile, MidiTrack, bpm2tempo
from strings_gb import PARTS, midi

PPQ = 960
TARGET = Path(__file__).with_name("时光机-弦乐.mid")


def write_score():
    score = MidiFile(type=1, ticks_per_beat=PPQ)
    meter = MidiTrack()
    score.tracks.append(meter)
    meter.name = "Time Machine - 83 BPM"
    meter.append(MetaMessage("time_signature", numerator=4, denominator=4))
    meter.append(MetaMessage("set_tempo", tempo=bpm2tempo(83)))
    meter.append(MetaMessage("key_signature", key="A"))
    names = ["Violins I", "Violins II", "Violas", "Cellos"]
    for ch, line in enumerate(PARTS):
        part = MidiTrack()
        part.name = names[ch]
        score.tracks.append(part)
        part.append(Message("program_change", channel=ch, program=48))
        part.append(
            Message(
                "control_change", channel=ch, control=10, value=[44, 77, 58, 79][ch]
            )
        )
        events = []
        for start, beats, name, db, *mark in line:
            onset = round((start - 200) * PPQ)
            length = round(beats * PPQ)
            note = midi(name)
            vel = min(
                124,
                round(106 * 10 ** ((db + 22) / 40)) + (8 if "accent" in mark else 0),
            )
            events.append(
                (onset, 2, Message("note_on", channel=ch, note=note, velocity=vel))
            )
            events.append(
                (onset + length, 0, Message("note_off", channel=ch, note=note))
            )
            if "swell" in mark:
                envelope = [(0, 66), (0.55, 117), (0.85, 105), (0.995, 85)]
            elif "accent" in mark:
                envelope = [(0, 118), (0.55, 102), (0.91, 70)]
            else:
                envelope = [(0, 104), (0.46, 111), (0.95, 95)]
            for ratio, level in envelope:
                events.append(
                    (
                        onset + round(ratio * length),
                        1,
                        Message("control_change", channel=ch, control=11, value=level),
                    )
                )
        prev = 0
        for tick, _, msg in sorted(events, key=lambda pair: pair[:2]):
            msg.time = tick - prev
            part.append(msg)
            prev = tick
    score.save(TARGET)
    check = MidiFile(TARGET)
    for line, track in zip(PARTS, check.tracks[1:], strict=True):
        on = [x.note for x in track if x.type == "note_on"]
        off = [x.note for x in track if x.type == "note_off"]
        assert on == off == [midi(x[2]) for x in line]
        print(track.name, len(on))
    print("Duration", check.length)


if __name__ == "__main__":
    write_score()
