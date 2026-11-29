//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of api_client;

class MerchantColorsDto {
  /// Returns a new [MerchantColorsDto] instance.
  MerchantColorsDto({
    required this.background,
    required this.onPrimary,
    required this.onSurface,
    required this.primary,
    required this.stampEmpty,
    required this.surface,
  });

  /// Page background
  String background;

  /// Text on primary
  String onPrimary;

  /// Text on surface/background
  String onSurface;

  /// Brand color
  String primary;

  /// Outline of an empty stamp
  String stampEmpty;

  /// Card background
  String surface;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is MerchantColorsDto &&
          other.background == background &&
          other.onPrimary == onPrimary &&
          other.onSurface == onSurface &&
          other.primary == primary &&
          other.stampEmpty == stampEmpty &&
          other.surface == surface;

  @override
  int get hashCode =>
      // ignore: unnecessary_parenthesis
      (background.hashCode) +
      (onPrimary.hashCode) +
      (onSurface.hashCode) +
      (primary.hashCode) +
      (stampEmpty.hashCode) +
      (surface.hashCode);

  @override
  String toString() =>
      'MerchantColorsDto[background=$background, onPrimary=$onPrimary, onSurface=$onSurface, primary=$primary, stampEmpty=$stampEmpty, surface=$surface]';

  Map<String, dynamic> toJson() {
    final json = <String, dynamic>{};
    json[r'background'] = this.background;
    json[r'onPrimary'] = this.onPrimary;
    json[r'onSurface'] = this.onSurface;
    json[r'primary'] = this.primary;
    json[r'stampEmpty'] = this.stampEmpty;
    json[r'surface'] = this.surface;
    return json;
  }

  /// Returns a new [MerchantColorsDto] instance and imports its values from
  /// [value] if it's a [Map], null otherwise.
  // ignore: prefer_constructors_over_static_methods
  static MerchantColorsDto? fromJson(dynamic value) {
    if (value is Map) {
      final json = value.cast<String, dynamic>();

      // Ensure that the map contains the required keys.
      // Note 1: the values aren't checked for validity beyond being non-null.
      // Note 2: this code is stripped in release mode!
      assert(() {
        assert(json.containsKey(r'background'),
            'Required key "MerchantColorsDto[background]" is missing from JSON.');
        assert(json[r'background'] != null,
            'Required key "MerchantColorsDto[background]" has a null value in JSON.');
        assert(json.containsKey(r'onPrimary'),
            'Required key "MerchantColorsDto[onPrimary]" is missing from JSON.');
        assert(json[r'onPrimary'] != null,
            'Required key "MerchantColorsDto[onPrimary]" has a null value in JSON.');
        assert(json.containsKey(r'onSurface'),
            'Required key "MerchantColorsDto[onSurface]" is missing from JSON.');
        assert(json[r'onSurface'] != null,
            'Required key "MerchantColorsDto[onSurface]" has a null value in JSON.');
        assert(json.containsKey(r'primary'),
            'Required key "MerchantColorsDto[primary]" is missing from JSON.');
        assert(json[r'primary'] != null,
            'Required key "MerchantColorsDto[primary]" has a null value in JSON.');
        assert(json.containsKey(r'stampEmpty'),
            'Required key "MerchantColorsDto[stampEmpty]" is missing from JSON.');
        assert(json[r'stampEmpty'] != null,
            'Required key "MerchantColorsDto[stampEmpty]" has a null value in JSON.');
        assert(json.containsKey(r'surface'),
            'Required key "MerchantColorsDto[surface]" is missing from JSON.');
        assert(json[r'surface'] != null,
            'Required key "MerchantColorsDto[surface]" has a null value in JSON.');
        return true;
      }());

      return MerchantColorsDto(
        background: mapValueOfType<String>(json, r'background')!,
        onPrimary: mapValueOfType<String>(json, r'onPrimary')!,
        onSurface: mapValueOfType<String>(json, r'onSurface')!,
        primary: mapValueOfType<String>(json, r'primary')!,
        stampEmpty: mapValueOfType<String>(json, r'stampEmpty')!,
        surface: mapValueOfType<String>(json, r'surface')!,
      );
    }
    return null;
  }

  static List<MerchantColorsDto> listFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final result = <MerchantColorsDto>[];
    if (json is List && json.isNotEmpty) {
      for (final row in json) {
        final value = MerchantColorsDto.fromJson(row);
        if (value != null) {
          result.add(value);
        }
      }
    }
    return result.toList(growable: growable);
  }

  static Map<String, MerchantColorsDto> mapFromJson(dynamic json) {
    final map = <String, MerchantColorsDto>{};
    if (json is Map && json.isNotEmpty) {
      json = json.cast<String, dynamic>(); // ignore: parameter_assignments
      for (final entry in json.entries) {
        final value = MerchantColorsDto.fromJson(entry.value);
        if (value != null) {
          map[entry.key] = value;
        }
      }
    }
    return map;
  }

  // maps a json object with a list of MerchantColorsDto-objects as value to a dart map
  static Map<String, List<MerchantColorsDto>> mapListFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final map = <String, List<MerchantColorsDto>>{};
    if (json is Map && json.isNotEmpty) {
      // ignore: parameter_assignments
      json = json.cast<String, dynamic>();
      for (final entry in json.entries) {
        map[entry.key] = MerchantColorsDto.listFromJson(
          entry.value,
          growable: growable,
        );
      }
    }
    return map;
  }

  /// The list of required keys that must be present in a JSON.
  static const requiredKeys = <String>{
    'background',
    'onPrimary',
    'onSurface',
    'primary',
    'stampEmpty',
    'surface',
  };
}
